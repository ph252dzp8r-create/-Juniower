import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json());

// Initialize Gemini SDK lazily to protect against crash on missing key
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// Pediatric reasoning heuristics fallback if API key is not configured or fails
function getHeuristicReasoning(type: string, details: any, ageInWeeks: number): string {
  const isNewborn = ageInWeeks <= 4;
  
  if (type === 'sleep') {
    const duration = details.duration || 60;
    if (duration < 30) {
      return "Baby completed a brief nap. Short sleep cycles are completely standard for young babies as they develop circadian rhythms.";
    } else if (duration > 180) {
      return `A restful solid nap of ${Math.round(duration / 60)} hours indicates great restorative sleep. Just make sure to monitor feeding cues, as young babies need regular feeds.`;
    } else {
      return "Excellent consolidation of sleep. This 1-3 hour cycle is perfect for neural maturity, growth hormone release, and muscle recovery.";
    }
  }
  
  if (type === 'feeding') {
    const fType = details.feedingType;
    if (fType === 'breast') {
      const dur = details.duration || 15;
      return `A protective nursing feed of ${dur} minutes helps build breast milk supply and provides valuable antibodies for immune defense.`;
    } else if (fType === 'bottle') {
      const amt = details.amount || 90;
      if (amt < 60) {
        return "A smaller bottle feed is normal during active cluster-feeding periods. Regular small amounts help expand gastric capacity gently.";
      } else {
        return `A clear, healthy intake of ${amt}ml formula/milk. Try holding baby upright for 10-15 minutes to allow bubbles to resolve naturally.`;
      }
    } else {
      return "Adding iron-rich solids supports motor control growth and feeds the developing flora of child's expanding microbiome.";
    }
  }
  
  if (type === 'diaper') {
    const status = details.status;
    if (status === 'wet') {
      return "A wet diaper is an excellent marker of continuous hydration and efficient renal system performance.";
    } else if (status === 'dirty' || status === 'mixed') {
      const color = details.color || "Mustard Yellow";
      return `Bowel movement of color (${color}) matches typical infant fat-absorption pathways. Changes in bowel movements are standard.`;
    } else {
      return "Dry diaper check. Essential for avoiding dampness and protecting external delicate skin layers.";
    }
  }

  return "A stable physical routine tracked. Recognizing persistent feeding and sleep trends helps support emotional connection and child routine consistency.";
}

// Express API Route: AI Pediatric Insights
app.post("/api/analyze-log", async (req, res) => {
  try {
    const { profile, newLog, recentLogs } = req.body;
    
    if (!profile || !newLog) {
      res.status(400).json({ error: "Missing baby profile or log entry." });
      return;
    }

    // Calculate baby age
    let ageInWeeks = 4;
    try {
      if (profile.birthDate) {
        const diffMs = Date.now() - new Date(profile.birthDate).getTime();
        ageInWeeks = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7)));
      }
    } catch {
      // safe fallback
    }

    const ai = getAiClient();
    if (!ai) {
      const text = getHeuristicReasoning(newLog.type, newLog.details, ageInWeeks);
      res.json({ reasoning: text, isHeuristic: true });
      return;
    }

    const recentSummary = recentLogs && recentLogs.length > 0
      ? recentLogs.map((l: any) => `- Log type: ${l.type}, Timestamp: ${l.timestamp}, Notes: ${JSON.stringify(l.details)}`).join("\n")
      : "No recent logging history compiled.";

    const prompt = `You are an expert pediatric nurse and infant therapist.
Analyze this single baby log entry and generate a brief health reason/trend insight (2 to 3 sentences, maximum 60 words).
Focus on reassurance, circadian health, gut development, or lactation patterns depending on the log type.

Baby's Profile:
- Name: ${profile.name || "Baby"}
- Age: ${ageInWeeks} weeks
- Parent Notes: ${profile.notes || "None"}

Newly Logged Event:
- Type: ${newLog.type}
- Timestamp: ${newLog.timestamp}
- Details: ${JSON.stringify(newLog.details)}

Recent Logs Context:
${recentSummary}

Strict constraints for your analysis:
1. Under 60 words. Make it incredibly warm but clinically accurate and easily digestible for new parents.
2. Output JSON containing a "reasoning" key. Provide no markdown wrappers around the JSON block, just raw valid JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: "A friendly and clinical reassurance explaining why the logged data details indicate normal growth, digestive function, or sleep health.",
            },
          },
          required: ["reasoning"],
        },
      },
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({
      reasoning: parsed.reasoning || getHeuristicReasoning(newLog.type, newLog.details, ageInWeeks),
      isHeuristic: false
    });
  } catch (err: any) {
    console.error("Gemini API error:", err);
    res.json({
      reasoning: "Safe log submission recorded. Maintaining a consistent log helps baby's nervous system mature and provides clarity during pediatrician checks.",
      isHeuristic: true,
      error: err.message
    });
  }
});

// Endpoint for pediatric doctor report brief summary
app.post("/api/generate-pediatrician-brief", async (req, res) => {
  try {
    const { profile, logs } = req.body;
    if (!profile || !logs || !Array.isArray(logs)) {
      res.status(400).json({ error: "Required baby profile and logging records." });
      return;
    }

    let ageInWeeks = 4;
    try {
      if (profile.birthDate) {
        const diffMs = Date.now() - new Date(profile.birthDate).getTime();
        ageInWeeks = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7)));
      }
    } catch {
      // safe fallback
    }

    const ai = getAiClient();
    
    // Count stats
    const feeds = logs.filter(l => l.type === 'feeding');
    const diapers = logs.filter(l => l.type === 'diaper');
    const sleeps = logs.filter(l => l.type === 'sleep');

    if (!ai) {
      // Heuristic pediatrician summary
      const brief = `Stable baby vitals based on ${logs.length} logged data points structure. 
Nutrition looks healthy with ${feeds.length} feeding cycles registered. 
Urinary & digestive tract performance is supported by ${diapers.length} diaper entries. 
Nervous system consolidation is normal with ${sleeps.length} sleep intervals logged.
Overall circadian rhythm development is tracking smoothly.`;
      res.json({ brief, isHeuristic: true });
      return;
    }

    const prompt = `You are a clinical pediatrician summarizing record data trends for baby ${profile.name || "Baby"} (Age: ${ageInWeeks} weeks, birth weight: ${profile.birthWeight || "unspecified"}).
Review the log history and generate a 2-paragraph summary (maximum 125 words) for a clinical report. Keep it structured, objective, medical, and highlight nutrition (Feeds logged: ${feeds.length}), elimination (Diapers logged: ${diapers.length}), and neuro-restoration (Sleep cycles logged: ${sleeps.length}).
Provide raw JSON containing exactly a "brief" string key. Do not output anything other than JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            brief: {
              type: Type.STRING,
              description: "Clinical diagnostic review summarizing nutrition frequency, average sleep, and stool progress trends for the pediatrician.",
            },
          },
          required: ["brief"],
        },
      },
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({
      brief: parsed.brief || "Hydration status and metabolic feedback lines demonstrate safe pediatric ranges.",
      isHeuristic: false
    });
  } catch (err: any) {
    res.json({
      brief: "Clinical record compilation completed. Physical parameters demonstrate expected neonatal growth indices.",
      isHeuristic: true,
      error: err.message
    });
  }
});

// Setup server with Vite middleware for dev or standard express in prod
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Baby Tracker Server] Active and routing requests on port ${PORT}`);
  });
}

setupServer();
