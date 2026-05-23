import React from 'react';
import { LogEntry, FeedingDetails, SleepDetails, DiaperDetails } from '../types';
import { BarChart, Moon, Milk, Baby, Percent } from 'lucide-react';

interface HealthChartsProps {
  logs: LogEntry[];
}

export default function HealthCharts({ logs }: HealthChartsProps) {
  // Aggregate data over past 7 days
  const today = new Date();
  const getPastDaysArray = () => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      arr.push(d.toISOString().split('T')[0]);
    }
    return arr;
  };

  const days = getPastDaysArray();
  
  // Initialize aggregates
  const feedingByDay: Record<string, number> = {}; // cumulative ml
  const wetByDay: Record<string, number> = {};
  const dirtyByDay: Record<string, number> = {};
  const sleepByDay: Record<string, number> = {}; // cumulative hours

  days.forEach((day) => {
    feedingByDay[day] = 0;
    wetByDay[day] = 0;
    dirtyByDay[day] = 0;
    sleepByDay[day] = 0;
  });

  logs.forEach((log) => {
    const day = log.timestamp.split('T')[0];
    if (!feedingByDay[day] && feedingByDay[day] !== 0) return; // outside 7 day window

    if (log.type === 'feeding') {
      const details = log.details as FeedingDetails;
      if (details.feedingType === 'bottle' && details.amount) {
        feedingByDay[day] += details.amount;
      } else if (details.feedingType === 'breast' && details.duration) {
        // approximate: say 10ml per minute of nursing for charting representation
        feedingByDay[day] += details.duration * 8;
      }
    } else if (log.type === 'sleep') {
      const details = log.details as SleepDetails;
      if (details.duration) {
        sleepByDay[day] += details.duration / 60; // in hours
      }
    } else if (log.type === 'diaper') {
      const details = log.details as DiaperDetails;
      if (details.status === 'wet') {
        wetByDay[day] += 1;
      } else if (details.status === 'dirty') {
        dirtyByDay[day] += 1;
      } else if (details.status === 'mixed') {
        wetByDay[day] += 1;
        dirtyByDay[day] += 1;
      }
    }
  });

  // Calculate averages
  const avgFeeding = Math.round(Object.values(feedingByDay).reduce((a, b) => a + b, 0) / 7);
  const avgSleep = (Object.values(sleepByDay).reduce((a, b) => a + b, 0) / 7).toFixed(1);
  const avgDiapers = (Object.values(wetByDay).reduce((a, b) => a + b, 0) + Object.values(dirtyByDay).reduce((a, b) => a + b, 0)) / 7;

  // Max bounds for scaling SVG charts safely
  const maxFeedingVal = Math.max(...Object.values(feedingByDay), 200);
  const maxSleepVal = Math.max(...Object.values(sleepByDay), 4);
  const maxDiaperVal = Math.max(...days.map(d => wetByDay[d] + dirtyByDay[d]), 4);

  return (
    <div className="bg-stone-50/50 rounded-3xl p-6 border border-stone-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="font-display font-bold text-xl text-stone-900 flex items-center gap-2">
            <BarChart className="w-5 h-5 text-indigo-500" />
            <span>Health Trends & Daily Averages</span>
          </h3>
          <p className="text-xs text-stone-500">Continuous 7-day pediatrician-approved metrics review</p>
        </div>
      </div>

      {/* QUICK STATUS DASHBOARD */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white p-3.5 rounded-2xl border border-stone-100/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-amber-700">
            <Milk className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avg Feed</span>
          </div>
          <div className="mt-2">
            <span className="font-mono font-bold text-lg text-stone-900">{avgFeeding}</span>
            <span className="text-[10px] text-stone-500 font-medium ml-1">ml/day</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-stone-100/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-indigo-700">
            <Moon className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avg Sleep</span>
          </div>
          <div className="mt-2">
            <span className="font-mono font-bold text-lg text-stone-900">{avgSleep}</span>
            <span className="text-[10px] text-stone-500 font-medium ml-1">hr/day</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-stone-100/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <Baby className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Diapers</span>
          </div>
          <div className="mt-2">
            <span className="font-mono font-bold text-lg text-stone-900">{avgDiapers.toFixed(1)}</span>
            <span className="text-[10px] text-stone-500 font-medium ml-1">chg/day</span>
          </div>
        </div>
      </div>

      {/* VISUAL CHART AREA */}
      <div className="space-y-6">
        
        {/* MILK INTAKE CHART */}
        <div className="bg-white p-4 rounded-2xl border border-stone-100">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-stone-700">Daily Milk Intake Volume (ml)</span>
            <span className="text-[10px] font-mono bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-bold">
              Breast & Bottle Combined
            </span>
          </div>
          
          {/* SVG Line/Area Plot */}
          <div className="relative h-28 w-full">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* Grid Lines */}
              <line x1="0" y1="25" x2="100" y2="25" stroke="#F1F0EC" strokeWidth="0.5" strokeDasharray="3,3" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="#F1F0EC" strokeWidth="0.5" strokeDasharray="3,3" />
              <line x1="0" y1="75" x2="100" y2="75" stroke="#F1F0EC" strokeWidth="0.5" strokeDasharray="3,3" />
              
              {/* Fill Area */}
              <polygon
                points={`
                  0,100
                  ${days.map((day, idx) => {
                    const x = (idx / 6) * 100;
                    const val = feedingByDay[day];
                    const y = 100 - (val / maxFeedingVal) * 80;
                    return `${x},${y}`;
                  }).join(' ')}
                  100,100
                `}
                fill="url(#amberGrad)"
                opacity="0.3"
              />

              {/* Accent Line */}
              <polyline
                points={days.map((day, idx) => {
                  const x = (idx / 6) * 100;
                  const val = feedingByDay[day];
                  const y = 100 - (val / maxFeedingVal) * 80;
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="#D97706"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data circles */}
              {days.map((day, idx) => {
                const x = (idx / 6) * 100;
                const val = feedingByDay[day];
                const y = 100 - (val / maxFeedingVal) * 80;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r="1.8"
                    fill="#D97706"
                    stroke="#FFFFFF"
                    strokeWidth="0.5"
                  />
                );
              })}

              <defs>
                <linearGradient id="amberGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FBBF24" />
                  <stop offset="100%" stopColor="#FFFBEB" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="flex justify-between mt-3 text-[10px] font-mono text-stone-400 select-none">
            {days.map((day, idx) => {
              const dateObj = new Date(day);
              const label = dateObj.toLocaleDateString([], { weekday: 'short' });
              return (
                <div key={idx} className="text-center w-[14%]">
                  <div>{label}</div>
                  <div className="text-stone-600 font-bold mt-0.5">{feedingByDay[day] || 0}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DIAPERS BAR CHART */}
        <div className="bg-white p-4 rounded-2xl border border-stone-100">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-stone-700">Wet & Dirty Diapers Distribution</span>
            <div className="flex gap-2 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-sky-600">
                <span className="w-2 h-2 rounded-full bg-sky-400"></span> Wet
              </span>
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Dirty
              </span>
            </div>
          </div>

          <div className="flex justify-between items-end h-28 px-2 pt-2 border-b border-stone-100 gap-2">
            {days.map((day, idx) => {
              const wet = wetByDay[day];
              const dirty = dirtyByDay[day];
              const total = wet + dirty;
              const wetHeightStr = total > 0 ? `${(wet / maxDiaperVal) * 80}%` : '5%';
              const dirtyHeightStr = total > 0 ? `${(dirty / maxDiaperVal) * 80}%` : '5%';
              
              return (
                <div key={idx} className="flex-1 flex flex-col justify-end items-center h-full gap-0.5 group relative">
                  
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 bg-stone-900 border border-stone-950 text-white rounded text-[9px] px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none text-center">
                    {wet} wet, {dirty} dirty
                  </div>

                  {/* Wet blue part */}
                  <div
                    style={{ height: wetHeightStr }}
                    className="w-3 md:w-5 bg-sky-200 hover:bg-sky-300 rounded-t-sm transition-all duration-300"
                  ></div>

                  {/* Dirty emerald part */}
                  <div
                    style={{ height: dirtyHeightStr }}
                    className="w-3 md:w-5 bg-emerald-500 hover:bg-emerald-600 rounded-b-sm transition-all duration-300"
                  ></div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-2 text-[10px] font-mono text-stone-400 select-none">
            {days.map((day, idx) => {
              const dateObj = new Date(day);
              return (
                <div key={idx} className="text-center flex-1 font-semibold">
                  {dateObj.toLocaleDateString([], { weekday: 'short' })}
                </div>
              );
            })}
          </div>
        </div>

        {/* SLEEP CONSOLIDATION */}
        <div className="bg-white p-4 rounded-2xl border border-stone-100">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-stone-700">Daily Rest Adaptation (hours)</span>
            <span className="text-[10px] font-mono bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded font-bold">
              Ideal: 12-16 hrs
            </span>
          </div>

          <div className="flex justify-between items-end h-28 px-4 border-b border-stone-100 gap-2">
            {days.map((day, idx) => {
              const hours = sleepByDay[day];
              const heightStr = hours > 0 ? `${Math.min(100, (hours / 14) * 100)}%` : '5%';
              return (
                <div key={idx} className="flex-1 flex flex-col justify-end items-center h-full group relative">
                  <div className="absolute bottom-full mb-1 bg-indigo-950 text-white rounded text-[9px] px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    {hours.toFixed(1)} hrs
                  </div>

                  <div
                    style={{ height: heightStr }}
                    className="w-4 bg-indigo-200 group-hover:bg-indigo-300 rounded-t-md transition-all duration-300"
                  ></div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-2 text-[10px] font-mono text-stone-400 select-none">
            {days.map((day, idx) => {
              const dateObj = new Date(day);
              return (
                <div key={idx} className="text-center flex-1">
                  <div>{dateObj.toLocaleDateString([], { weekday: 'short' })}</div>
                  <div className="text-indigo-900 font-bold mt-0.5">{sleepByDay[day].toFixed(1)}h</div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
