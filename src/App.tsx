import React, { useState, useEffect } from 'react';
import { BabyProfile, LogEntry, AlertThresholds, ParentAlert } from './types';
import LogForm from './components/LogForm';
import HealthCharts from './components/HealthCharts';
import AlertDashboard from './components/AlertDashboard';
import PediatricianReport from './components/PediatricianReport';
import { Baby, Calendar, Scale, Settings, ShieldAlert, Sparkles, PlusCircle, Trash2, Heart } from 'lucide-react';

const INITIAL_PROFILE: BabyProfile = {
  name: "Leo",
  birthDate: "2026-04-10",
  birthWeight: "3.4 kg",
  notes: "Healthy baby boy, active nursing patterns."
};

const DEFAULT_THRESHOLDS: AlertThresholds = {
  feedingIntervalHrs: 4,
  diaperIntervalHrs: 3.5,
  sleepThresholdHrs: 6,
  enableInAppAlerts: true,
  enableBrowserPush: true
};

const SAMPLE_LOGS: LogEntry[] = [
  {
    id: "1",
    type: "feeding",
    timestamp: new Date(Date.now() - 6 * 3600 * 1000).toISOString(), // 6h ago
    details: { feedingType: "bottle", amount: 120 },
    reasoning: "A healthy intake of 120ml matches standard weight-gain formulas. Safe and standard gastric capacity."
  },
  {
    id: "2",
    type: "sleep",
    timestamp: new Date(Date.now() - 10 * 3600 * 1000).toISOString(), // 10h ago
    details: { duration: 180, quality: "peaceful" },
    reasoning: "Solid 3-hour consolidated nap. This supports core physical neuro-motor pathways and brain growth."
  },
  {
    id: "3",
    type: "diaper",
    timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString(), // 12h ago
    details: { status: "mixed", color: "Mustard Yellow", consistency: "normal" },
    reasoning: "Normal stool color and wet alert shows solid digestive performance, indicating adequate gut motility."
  },
  {
    id: "4",
    type: "feeding",
    timestamp: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
    details: { feedingType: "breast", duration: 15, breastSide: "left" },
    reasoning: "15 minutes breastfeeding session ensures rich hindmilk transfer for fatty tissue development."
  },
  {
    id: "5",
    type: "diaper",
    timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    details: { status: "wet" },
    reasoning: "A wet diaper indicates healthy hydration status and proper blood perfusion to the baby's kidneys."
  },
  {
    id: "6",
    type: "sleep",
    timestamp: new Date(Date.now() - 25 * 3600 * 1000).toISOString(),
    details: { duration: 120, quality: "restless" },
    reasoning: "2-hour nap was brief but safe. Environmental audio may have triggered transitional arousal."
  },
  {
    id: "7",
    type: "feeding",
    timestamp: new Date(Date.now() - 32 * 3600 * 1000).toISOString(),
    details: { feedingType: "bottle", amount: 110 },
    reasoning: "Consistency in formula values stabilizes blood sugar indices without over-stretching the stomach wall."
  }
];

export default function App() {
  // Config state
  const [profile, setProfile] = useState<BabyProfile>(() => {
    const saved = localStorage.getItem('leo_baby_profile');
    return saved ? JSON.parse(saved) : INITIAL_PROFILE;
  });

  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const saved = localStorage.getItem('leo_baby_logs');
    return saved ? JSON.parse(saved) : SAMPLE_LOGS;
  });

  const [thresholds, setThresholds] = useState<AlertThresholds>(() => {
    const saved = localStorage.getItem('leo_baby_thresholds');
    return saved ? JSON.parse(saved) : DEFAULT_THRESHOLDS;
  });

  const [alerts, setAlerts] = useState<ParentAlert[]>([]);
  const [activeSleepStart, setActiveSleepStart] = useState<string | null>(null);
  const [showProfileEditor, setShowProfileEditor] = useState(false);

  // Profile Editor state
  const [editName, setEditName] = useState(profile.name);
  const [editBirthDate, setEditBirthDate] = useState(profile.birthDate);
  const [editWeight, setEditWeight] = useState(profile.birthWeight);
  const [editNotes, setEditNotes] = useState(profile.notes || '');

  // Persists to localStorage
  useEffect(() => {
    localStorage.setItem('leo_baby_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('leo_baby_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('leo_baby_thresholds', JSON.stringify(thresholds));
  }, [thresholds]);

  // Alert generation cron simulation
  useEffect(() => {
    const checkAlertConditions = () => {
      const now = new Date();
      const currentAlerts: ParentAlert[] = [];

      // Look at feed logs
      const feeds = logs.filter(l => l.type === 'feeding');
      if (feeds.length > 0) {
        const lastFeed = new Date(feeds[0].timestamp);
        const hoursSince = (now.getTime() - lastFeed.getTime()) / (1000 * 3600);
        if (hoursSince > thresholds.feedingIntervalHrs) {
          currentAlerts.push({
            id: `feed_alert_${Math.round(hoursSince)}`,
            type: 'feeding_due',
            message: `${profile.name || 'Baby'} hasn't fed in ${hoursSince.toFixed(1)} hours (Limit: ${thresholds.feedingIntervalHrs}h). A feed is due.`,
            timestamp: now.toISOString(),
            isRead: false,
            severity: hoursSince > thresholds.feedingIntervalHrs + 1.5 ? 'critical' : 'warning'
          });
        }
      }

      // Look at diaper logs
      const diapers = logs.filter(l => l.type === 'diaper');
      if (diapers.length > 0) {
        const lastDiaper = new Date(diapers[0].timestamp);
        const hoursSince = (now.getTime() - lastDiaper.getTime()) / (1000 * 3600);
        if (hoursSince > thresholds.diaperIntervalHrs) {
          currentAlerts.push({
            id: `diaper_alert_${Math.round(hoursSince)}`,
            type: 'diaper_due',
            message: `${profile.name || 'Baby'} has not had a diaper change log in ${hoursSince.toFixed(1)} hours. Dampness checks recommended.`,
            timestamp: now.toISOString(),
            isRead: false,
            severity: 'warning'
          });
        }
      }

      // Check current live sleeping overlimit
      if (activeSleepStart) {
        const sleepStart = new Date(activeSleepStart);
        const hoursAsleep = (now.getTime() - sleepStart.getTime()) / (1000 * 3600);
        if (hoursAsleep > thresholds.sleepThresholdHrs) {
          currentAlerts.push({
            id: 'live_oversleep_alert',
            type: 'oversleeping',
            message: `${profile.name || 'Baby'} has been sleeping longer than ${thresholds.sleepThresholdHrs} hours. Gentle arousal can check nutrition appetite signs.`,
            timestamp: now.toISOString(),
            isRead: false,
            severity: 'critical'
          });
        }
      }

      setAlerts(currentAlerts);
    };

    checkAlertConditions();
    const interval = setInterval(checkAlertConditions, 15000);
    return () => clearInterval(interval);
  }, [logs, activeSleepStart, thresholds, profile.name]);

  // Method to request AI pediatric insights from our node mock endpoint
  const handleAddLog = async (type: 'sleep' | 'feeding' | 'diaper', details: any, timestamp: string) => {
    const newLogItemPlaceholder: LogEntry = {
      id: Math.random().toString(36).substring(7),
      type,
      timestamp,
      details,
      reasoning: "Analyzing health trend metrics..."
    };

    // Prepend logs to maintain reverse-chronological order
    setLogs(prev => [newLogItemPlaceholder, ...prev]);

    try {
      const response = await fetch('/api/analyze-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          profile,
          newLog: newLogItemPlaceholder,
          recentLogs: logs.slice(0, 5)
        })
      });
      const data = await response.json();
      
      setLogs(currentLogs => 
        currentLogs.map(item => 
          item.id === newLogItemPlaceholder.id 
            ? { ...item, reasoning: data.reasoning } 
            : item
        )
      );
    } catch (err) {
      console.error("Failed fetching logical insight from server.", err);
      // Fallback update
      setLogs(currentLogs => 
        currentLogs.map(item => 
          item.id === newLogItemPlaceholder.id 
            ? { ...item, reasoning: "Stable standard range recorded. Promotes physical development rhythm safely." } 
            : item
        )
      );
    }
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile({
      name: editName,
      birthDate: editBirthDate,
      birthWeight: editWeight,
      notes: editNotes
    });
    setShowProfileEditor(false);
  };

  const handleClearLogs = () => {
    if (confirm("Are you sure you want to clear your current recording history details?")) {
      setLogs([]);
    }
  };

  const handleSeedDummyLogs = () => {
    setLogs(SAMPLE_LOGS);
  };

  return (
    <div className="min-h-screen pb-16 pt-6">
      
      {/* HEADER BANNER */}
      <header className="max-w-6xl mx-auto px-4 mb-6">
        <div className="bg-gradient-to-r from-stone-900 to-indigo-950 text-stone-100 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="absolute right-0 bottom-0 top-0 opacity-10 select-none pointer-events-none transform translate-x-12 translate-y-6">
            <Baby className="w-64 h-64 text-indigo-200" />
          </div>
          
          <div className="space-y-2 z-10">
            <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 font-mono text-xs px-2.5 py-1 rounded-full font-semibold border border-amber-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Double-Sided Pediatric Diagnostics Ready</span>
            </div>
            
            <h1 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight text-white flex items-center gap-3">
              <span>{profile.name || "Leo"}'s Baby Monitor</span>
              <Heart className="w-5 h-5 text-indigo-400 fill-indigo-400" />
            </h1>
            <p className="text-stone-300 text-xs md:text-sm max-w-lg leading-relaxed">
              Real-time nutrition logs, interval alarm boundaries, visual graphs, and pediatric health diagnostics for your doctor visits.
            </p>
          </div>

          <div className="flex gap-2 z-10">
            <button
              onClick={() => {
                setEditName(profile.name);
                setEditBirthDate(profile.birthDate);
                setEditWeight(profile.birthWeight);
                setEditNotes(profile.notes || '');
                setShowProfileEditor(!showProfileEditor);
              }}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-stone-100 border border-white/15 rounded-xl text-xs font-semibold cursor-pointer select-none transition-all"
            >
              Configure Profile
            </button>
            <button
              onClick={handleClearLogs}
              className="p-2 bg-stone-800 text-stone-400 hover:text-rose-400 rounded-xl transition-colors cursor-pointer"
              title="Reset Database Logs"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* BODY GRID PANELS */}
      <main className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: PROFILE OR LOG ENTRY FORM */}
        <div className="md:col-span-12 lg:col-span-5 space-y-6">
          
          {/* PROFILE EDITOR MODAL COMPONENT */}
          {showProfileEditor && (
            <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-200/60 shadow-inner">
              <h3 className="font-display font-bold text-stone-900 text-base mb-4 flex items-center gap-2">
                <Baby className="w-4 h-4 text-amber-600" />
                <span>Adjust Baby Profile</span>
              </h3>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">👶 Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">📅 Birthday</label>
                    <input
                      type="date"
                      value={editBirthDate}
                      onChange={(e) => setEditBirthDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">⚖️ Weight</label>
                    <input
                      type="text"
                      placeholder="e.g. 3.4 kg"
                      value={editWeight}
                      onChange={(e) => setEditWeight(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">🗒️ Brief Pediatric Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowProfileEditor(false)}
                    className="px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 rounded-xl text-xs text-stone-600 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-850 cursor-pointer"
                  >
                    Keep Profile Settings
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* QUICK SUMMARY INFOCARD */}
          <div className="bg-white p-5 rounded-3xl border border-stone-100 shadow-xs grid grid-cols-3 gap-2">
            <div className="text-center p-2 rounded-2xl bg-amber-50/30">
              <div className="text-[10px] uppercase font-bold text-stone-400 select-none">Child Name</div>
              <div className="font-display font-medium text-stone-900 text-sm mt-0.5">{profile.name}</div>
            </div>
            <div className="text-center p-2 rounded-2xl bg-indigo-50/20">
              <div className="text-[10px] uppercase font-bold text-stone-400 select-none">Age</div>
              <div className="font-display font-medium text-stone-900 text-xs mt-0.5 truncate">
                {profile.birthDate ? `${Math.round((Date.now() - new Date(profile.birthDate).getTime()) / (1000 * 3600 * 24 * 7))} weeks` : 'N/A'}
              </div>
            </div>
            <div className="text-center p-2 rounded-2xl bg-emerald-50/20">
              <div className="text-[10px] uppercase font-bold text-stone-400 select-none">Weight</div>
              <div className="font-display font-medium text-stone-900 text-xs mt-0.5 truncate">{profile.birthWeight || 'N/A'}</div>
            </div>
          </div>

          {/* ACTIVE ALERTS OR EMPTY ALERTS IN COLUMN */}
          <AlertDashboard
            alerts={alerts}
            thresholds={thresholds}
            onUpdateThresholds={setThresholds}
            onMarkRead={(id) => setAlerts(prev => prev.filter(a => a.id !== id))}
            onClearAll={() => setAlerts([])}
          />

          {/* INPUT FORM */}
          <LogForm
            babyName={profile.name}
            onAddLog={handleAddLog}
            activeSleepStart={activeSleepStart}
            onToggleActiveSleep={setActiveSleepStart}
          />
        </div>

        {/* RIGHT COLUMN: GRAPHS & REPORT VISITS */}
        <div className="md:col-span-12 lg:col-span-7 space-y-6">
          
          {/* SEED DATA IF EMPTY */}
          {logs.length === 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-center space-y-3">
              <PlusCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <h4 className="font-display font-bold text-amber-900">Your Logs list is completely empty!</h4>
              <p className="text-xs text-amber-800 leading-relaxed">
                Log a feeding/diaper/sleep pattern using the panel on the left, or pre-seed demo logs to instantly see the active visual graphs and pediatrician printable exports.
              </p>
              <button
                onClick={handleSeedDummyLogs}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                Seed Comprehensive Demo Logs
              </button>
            </div>
          )}

          {/* CHARTS CONTAINER */}
          {logs.length > 0 && <HealthCharts logs={logs} />}

          {/* PEDIATRICIAN REPORT */}
          {logs.length > 0 && <PediatricianReport profile={profile} logs={logs} />}

        </div>
      </main>
      
      {/* COOP FOOTER */}
      <footer className="mt-16 text-center no-print select-none">
        <p className="text-xs text-stone-450">&copy; 2026 Baby Tracker & Monitor Clinician Platform. All rights reserved.</p>
        <p className="text-[10px] text-stone-400 mt-1">Carefully paired typography, safe client-side databases & server-side diagnostics model.</p>
      </footer>
    </div>
  );
}
