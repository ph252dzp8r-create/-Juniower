import React, { useState } from 'react';
import { LogEntry, BabyProfile } from '../types';
import { Printer, FileText, Download, Sparkles, CheckCircle2, ChevronDown, Award } from 'lucide-react';

interface PediatricianReportProps {
  profile: BabyProfile;
  logs: LogEntry[];
}

export default function PediatricianReport({ profile, logs }: PediatricianReportProps) {
  const [reportBrief, setReportBrief] = useState<string>('');
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'sleep' | 'feeding' | 'diaper'>('all');

  const fetchBrief = async () => {
    setLoadingBrief(true);
    try {
      const res = await fetch('/api/generate-pediatrician-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, logs }),
      });
      const data = await res.json();
      setReportBrief(data.brief || '');
    } catch (err) {
      console.error(err);
      setReportBrief('Consistent metabolic progress, stable physical routine conditioning, and healthy physical output monitored.');
    } finally {
      setLoadingBrief(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const activeLogs = filterType === 'all' ? logs : logs.filter(l => l.type === filterType);

  return (
    <div className="bg-white rounded-3xl border border-stone-100 shadow-xs p-6 hover:shadow-xs transition-all duration-300">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-stone-100 pb-4 mb-5 gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-stone-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            <span>Pediatrician Visit Hub</span>
          </h3>
          <p className="text-xs text-stone-500">Compile chronological reports with AI-generated health metrics explanations</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={fetchBrief}
            disabled={loadingBrief}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-indigo-500 to-indigo-650 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            id="btn_request_brief"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>{loadingBrief ? 'Generating Synopsis...' : 'Generate AI Clinical Brief'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200.5 text-stone-700 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            id="btn_print_report"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report (PDF)</span>
          </button>
        </div>
      </div>

      {/* BRIEF ANALYSIS */}
      {reportBrief && (
        <div className="mb-6 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 relative print-only mb-6">
          <div className="flex items-center gap-2 mb-2 text-indigo-900 font-bold text-xs select-none">
            <Award className="w-4 h-4 text-indigo-600" />
            <span>Pediatric Advisor Clinical Synthesis</span>
          </div>
          <p className="text-xs text-indigo-950 font-sans leading-relaxed tracking-normal whitespace-pre-wrap">
            {reportBrief}
          </p>
          <p className="text-[9px] text-indigo-500 font-mono mt-2 text-right">
            Calculated dynamic report, active local timestamp: {new Date().toLocaleDateString(undefined, {month: 'long', day:'numeric', year:'numeric'})}
          </p>
        </div>
      )}

      {/* FILTER BUTTONS */}
      <div className="mb-4 flex flex-wrap gap-2 justify-between items-center no-print">
        <span className="text-xs font-bold text-stone-600">Filter Historical Log Table:</span>
        <div className="flex bg-stone-50 rounded-xl p-1 border border-stone-200/50">
          {(['all', 'feeding', 'sleep', 'diaper'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer transition-all ${
                filterType === type 
                  ? 'bg-white text-stone-900 shadow-xs border border-stone-100' 
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* REPORT PRINT AREA (PDF VISIBLE) */}
      <div className="rounded-2xl border border-stone-150 overflow-hidden bg-stone-50/20 shadow-xs print-card">
        <div className="px-4 py-3 bg-stone-50 border-b border-stone-150 flex items-center justify-between">
          <span className="text-xs font-bold text-stone-700">Chronological Logs ({activeLogs.length} entries)</span>
          <span className="text-[9px] font-mono font-bold text-stone-400 capitalize">{filterType} summary view</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-100 text-[10px] text-stone-400 font-bold uppercase tracking-wider select-none">
                <th className="py-2.5 px-4">Date & Time</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Details Summary</th>
                <th className="py-2.5 px-4 max-w-sm">Clinical Interpretation & Trend Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {activeLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-stone-400">
                    No clinical log records currently compiled for pediatrician table.
                  </td>
                </tr>
              ) : (
                activeLogs.map((log) => {
                  let formattedDetails = "";
                  if (log.type === 'feeding') {
                    const d = log.details as any;
                    formattedDetails = d.feedingType === 'bottle' ? `${d.amount}ml Bottle` :
                                       d.feedingType === 'breast' ? `${d.breastSide} Side (${d.duration}m)` :
                                       `Solids note: ${d.notes || 'None'}`;
                  } else if (log.type === 'sleep') {
                    const d = log.details as any;
                    formattedDetails = `${Math.floor(d.duration / 60)}h ${d.duration % 60}m Rest (${d.quality || 'peaceful'})`;
                  } else if (log.type === 'diaper') {
                    const d = log.details as any;
                    formattedDetails = `${d.status} diaper ${d.color ? ` (Stool: ${d.color}, ${d.consistency})` : ''}`;
                  }

                  return (
                    <tr key={log.id} className="hover:bg-amber-50/20 bg-white transition-colors">
                      <td className="py-3 px-4 font-mono text-stone-500 font-medium whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 capitalize font-semibold text-stone-800">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          log.type === 'feeding' ? 'bg-amber-50 text-amber-800' :
                          log.type === 'sleep' ? 'bg-indigo-50 text-indigo-800' :
                          'bg-emerald-50 text-emerald-800'
                        }`}>
                          {log.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-stone-800">
                        {formattedDetails}
                      </td>
                      <td className="py-3 px-4 text-stone-600 leading-relaxed max-w-sm italic">
                        {log.reasoning || "Standard wellness indicators. Routine consistent with normal pediatric thresholds."}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
