import React, { useState } from 'react';
import { ParentAlert, AlertThresholds } from '../types';
import { Bell, Settings, Pocket, Check, RefreshCw, Volume2, ShieldAlert } from 'lucide-react';

interface AlertDashboardProps {
  alerts: ParentAlert[];
  thresholds: AlertThresholds;
  onUpdateThresholds: (thresholds: AlertThresholds) => void;
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
}

export default function AlertDashboard({
  alerts,
  thresholds,
  onUpdateThresholds,
  onMarkRead,
  onClearAll
}: AlertDashboardProps) {
  const [showSettings, setShowSettings] = useState(false);
  const unreadCount = alerts.filter(a => !a.isRead).length;

  // Sound tester
  const testBellChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now); // D5
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } catch {
      // safe bypass
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-100 shadow-xs p-6 hover:shadow-xs transition-all duration-300">
      <div className="flex items-center justify-between border-b border-stone-100 pb-4 mb-4">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bell className="w-5 h-5 text-indigo-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono font-bold text-[8px] px-1 rounded-full animate-bounce">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-stone-900">Real-time Parent Alerts</h3>
            <p className="text-xs text-stone-500">Auto-evaluates intervals against smart medical ranges</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="p-1.5 hover:bg-stone-50 rounded-lg text-stone-500 hover:text-stone-900 border border-stone-200 shadow-xs cursor-pointer flex items-center justify-center"
            title="Configure Threshold Limits"
            id="btn_alert_settings"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          {alerts.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs px-2.5 py-1 text-stone-600 hover:text-stone-900 bg-stone-50 hover:bg-stone-100 border border-stone-200.5 rounded-lg cursor-pointer"
            >
              Dismiss All
            </button>
          )}
        </div>
      </div>

      {/* SETTINGS DRAWER EXPAND */}
      {showSettings && (
        <div className="mb-5 p-4 bg-stone-50 rounded-2xl border border-stone-200/60 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-800">Alert Configuration Thresholds</span>
            <button
              type="button"
              onClick={testBellChime}
              className="flex items-center gap-1 text-[10px] bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-800 font-bold px-2 py-1 rounded cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test Chime</span>
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-stone-600 font-medium">Feeding interval alert</span>
                <span className="font-mono font-bold text-stone-800">{thresholds.feedingIntervalHrs} hours</span>
              </div>
              <input
                type="range"
                min="2"
                max="8"
                step="0.5"
                value={thresholds.feedingIntervalHrs}
                onChange={(e) => onUpdateThresholds({ ...thresholds, feedingIntervalHrs: Number(e.target.value) })}
                className="w-full accent-indigo-650 h-1 rounded"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-stone-600 font-medium">Diaper Wet Interval Alert</span>
                <span className="font-mono font-bold text-stone-800">{thresholds.diaperIntervalHrs} hours</span>
              </div>
              <input
                type="range"
                min="2"
                max="6"
                step="0.5"
                value={thresholds.diaperIntervalHrs}
                onChange={(e) => onUpdateThresholds({ ...thresholds, diaperIntervalHrs: Number(e.target.value) })}
                className="w-full accent-indigo-650 h-1 rounded"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-stone-600 font-medium">Max Continuous Sleep limit</span>
                <span className="font-mono font-bold text-stone-800">{thresholds.sleepThresholdHrs} hours</span>
              </div>
              <input
                type="range"
                min="3"
                max="12"
                step="0.5"
                value={thresholds.sleepThresholdHrs}
                onChange={(e) => onUpdateThresholds({ ...thresholds, sleepThresholdHrs: Number(e.target.value) })}
                className="w-full accent-indigo-650 h-1 rounded"
              />
            </div>

            {/* AUDIO & CHIME CONTROLS */}
            <div className="flex flex-col gap-2 pt-2 border-t border-stone-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thresholds.enableInAppAlerts}
                  onChange={(e) => onUpdateThresholds({ ...thresholds, enableInAppAlerts: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-505"
                />
                <span className="text-xs text-stone-700 font-medium">Sound chime notifications on events</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thresholds.enableBrowserPush}
                  onChange={(e) => onUpdateThresholds({ ...thresholds, enableBrowserPush: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-505"
                />
                <span className="text-xs text-stone-700 font-medium">Browser In-App Banner Alerts</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ALERTS FEED */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {alerts.length === 0 ? (
          <div className="py-6 flex flex-col items-center text-center text-stone-400 bg-stone-50 rounded-2xl border border-dotted border-stone-200">
            <Check className="w-5 h-5 text-emerald-500 mb-1 animate-bounce" />
            <span className="text-xs font-semibold text-stone-700 select-none">All Vitals Clear & Settled</span>
            <span className="text-[10px] text-stone-400 select-none">Baby details are completely synchronized.</span>
          </div>
        ) : (
          alerts.map((alert) => {
            const isWarning = alert.severity === 'warning';
            const isCritical = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                className={`p-3.5 rounded-2xl flex items-start gap-3 transition-colors border leading-relaxed ${
                  alert.isRead ? 'bg-stone-50 border-stone-100 text-stone-500' :
                  isCritical ? 'bg-rose-50 border-rose-100 text-rose-950 shadow-xs' :
                  isWarning ? 'bg-amber-50 border-amber-100 text-amber-950' :
                  'bg-blue-50 border-blue-100 text-blue-950'
                }`}
              >
                <div className="mt-0.5">
                  <ShieldAlert className={`w-4 h-4 ${
                    isCritical ? 'text-rose-600 animate-pulse' :
                    isWarning ? 'text-amber-600' : 'text-blue-500'
                  }`} />
                </div>
                
                <div className="flex-1">
                  <p className="text-xs font-semibold leading-tight">{alert.message}</p>
                  <p className="text-[9px] text-stone-400 font-mono mt-0.5">
                    {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                {!alert.isRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(alert.id)}
                    className="p-1 hover:bg-stone-100 rounded-md text-stone-500 hover:text-stone-900 cursor-pointer"
                    title="Dismiss alert"
                  >
                    <Check className="w-3.5 h-3.5 text-stone-400 hover:text-emerald-500" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
