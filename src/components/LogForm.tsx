import React, { useState, useEffect } from 'react';
import { Milk, Baby, Moon, Clock, Sparkles } from 'lucide-react';
import { FeedingType, DiaperStatus, SleepQuality } from '../types';

interface LogFormProps {
  babyName: string;
  onAddLog: (type: 'sleep' | 'feeding' | 'diaper', details: any, timestamp: string) => Promise<void>;
  activeSleepStart: string | null;
  onToggleActiveSleep: (time: string | null) => void;
}

export default function LogForm({ babyName, onAddLog, activeSleepStart, onToggleActiveSleep }: LogFormProps) {
  const [activeTab, setActiveTab] = useState<'feeding' | 'sleep' | 'diaper'>('feeding');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customTime, setCustomTime] = useState('');
  
  // Feeding state
  const [feedingType, setFeedingType] = useState<FeedingType>('bottle');
  const [bottleAmount, setBottleAmount] = useState<number>(120); // ml
  const [breastSide, setBreastSide] = useState<'left' | 'right' | 'both'>('left');
  const [breastDuration, setBreastDuration] = useState<number>(15); // minutes
  const [solidsNotes, setSolidsNotes] = useState<string>('');

  // Sleep state
  const [sleepDuration, setSleepDuration] = useState<number>(60); // minutes
  const [sleepQuality, setSleepQuality] = useState<SleepQuality>('peaceful');
  const [sleepNotes, setSleepNotes] = useState<string>('');
  
  // Diaper state
  const [diaperStatus, setDiaperStatus] = useState<DiaperStatus>('wet');
  const [stoolColor, setStoolColor] = useState<string>('Mustard Yellow');
  const [stoolConsistency, setStoolConsistency] = useState<'normal' | 'watery' | 'constipated'>('normal');
  const [diaperNotes, setDiaperNotes] = useState<string>('');

  // Play a soft bell notification chime using HTML5 Web Audio Synthesis
  const playCozyChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now); // C5
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.4);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.12); // E5
      gain2.gain.setValueAtTime(0.12, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.52);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.52);
    } catch {
      // safe bypass if blocked by context
    }
  };

  const [activeSleepMin, setActiveSleepMin] = useState(0);
  useEffect(() => {
    if (!activeSleepStart) return;
    const interval = setInterval(() => {
      const diffMs = Date.now() - new Date(activeSleepStart).getTime();
      setActiveSleepMin(Math.floor(diffMs / 60000));
    }, 5000);
    return () => clearInterval(interval);
  }, [activeSleepStart]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    let timestamp = new Date().toISOString();
    if (customTime) {
      const todayDate = new Date().toISOString().split('T')[0];
      try {
        timestamp = new Date(`${todayDate}T${customTime}`).toISOString();
      } catch {
        timestamp = new Date().toISOString();
      }
    }

    let details: any = {};
    if (activeTab === 'feeding') {
      details = {
        feedingType,
        notes: feedingType === 'solids' ? solidsNotes : ''
      };
      if (feedingType === 'bottle') {
        details.amount = bottleAmount;
      } else if (feedingType === 'breast') {
        details.breastSide = breastSide;
        details.duration = breastDuration;
      }
    } else if (activeTab === 'sleep') {
      details = {
        duration: sleepDuration,
        quality: sleepQuality,
        notes: sleepNotes
      };
    } else if (activeTab === 'diaper') {
      details = {
        status: diaperStatus,
        notes: diaperNotes
      };
      if (diaperStatus === 'dirty' || diaperStatus === 'mixed') {
        details.color = stoolColor;
        details.consistency = stoolConsistency;
      }
    }

    try {
      await onAddLog(activeTab, details, timestamp);
      playCozyChime();
      setSolidsNotes('');
      setSleepNotes('');
      setDiaperNotes('');
      setCustomTime('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogActiveSleepEnd = async () => {
    if (!activeSleepStart) return;
    setIsSubmitting(true);
    const start = new Date(activeSleepStart);
    const end = new Date();
    const duration = Math.max(1, Math.floor((end.getTime() - start.getTime()) / 60000));

    const details = {
      duration,
      quality: 'peaceful',
      notes: 'Active live sleep tracking session completed'
    };

    try {
      await onAddLog('sleep', details, start.toISOString());
      onToggleActiveSleep(null);
      playCozyChime();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-100 shadow-xs p-6 hover:shadow-xs transition-all duration-300">
      <div className="flex border-b border-stone-100 pb-3 mb-6 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('feeding')}
          className={`flex-1 py-2.5 px-2 rounded-xl flex items-center justify-center gap-2 font-display font-semibold text-xs md:text-sm cursor-pointer transition-all duration-200 ${
            activeTab === 'feeding' 
              ? 'bg-amber-50 text-amber-900 border border-amber-200 shadow-inner' 
              : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'
          }`}
          id="btn_feed_tab"
        >
          <Milk className="w-4 h-4 text-amber-600" />
          <span>Feedings</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sleep')}
          className={`flex-1 py-2.5 px-2 rounded-xl flex items-center justify-center gap-2 font-display font-semibold text-xs md:text-sm cursor-pointer transition-all duration-200 ${
            activeTab === 'sleep' 
              ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 shadow-inner' 
              : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'
          }`}
          id="btn_sleep_tab"
        >
          <Moon className="w-4 h-4 text-indigo-600" />
          <span>Sleep Sessions</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('diaper')}
          className={`flex-1 py-2.5 px-2 rounded-xl flex items-center justify-center gap-2 font-display font-semibold text-xs md:text-sm cursor-pointer transition-all duration-200 ${
            activeTab === 'diaper' 
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 shadow-inner' 
              : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'
          }`}
          id="btn_diaper_tab"
        >
          <Baby className="w-4 h-4 text-emerald-600" />
          <span>Diapers</span>
        </button>
      </div>

      {activeTab === 'sleep' && activeSleepStart && (
        <div className="mb-6 p-5 bg-indigo-50/80 rounded-2xl border border-indigo-100 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute right-0 top-0 w-20 h-20 bg-indigo-100/40 rounded-full animate-ripple"></div>
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs text-indigo-600 mb-3 animate-pulse">
            <Clock className="w-5 h-5 animate-spin" style={{ animationDuration: '8s' }} />
          </div>
          <h4 className="font-display font-semibold text-indigo-900 text-base">
            {babyName || 'Baby'} is Sleeping Now
          </h4>
          <p className="font-mono text-xs text-indigo-750 opacity-90 mt-1">
            Nap started at {new Date(activeSleepStart).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          </p>
          <div className="font-mono font-bold text-3xl text-indigo-950 mt-3 flex items-baseline gap-1">
            {activeSleepMin}
            <span className="text-sm font-sans font-normal text-indigo-700">minutes asleep</span>
          </div>
          
          <div className="flex gap-3 mt-4 w-full justify-center z-10">
            <button
              type="button"
              onClick={() => onToggleActiveSleep(null)}
              className="px-4 py-2 bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLogActiveSleepEnd}
              disabled={isSubmitting}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
            >
              Wake Up & Log
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* EVENT TIME */}
        <div>
          <label className="block text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-1.5">
            Log Time of Event
          </label>
          <div className="flex gap-2">
            <input
              type="time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="px-3 py-2 bg-stone-50 border border-stone-200 text-sm rounded-xl focus:outline-none focus:border-stone-400 w-full"
            />
            {customTime && (
              <button
                type="button"
                onClick={() => setCustomTime('')}
                className="px-3 text-xs text-indigo-600 font-semibold bg-stone-50 border border-stone-200 rounded-xl cursor-pointer"
              >
                Reset to Now
              </button>
            )}
          </div>
          <p className="text-[10px] text-stone-400 mt-1">
            {customTime ? "Using custom time today." : "Defaults to current real-time."}
          </p>
        </div>

        {/* FEEDING TYPE TAB CONTENT */}
        {activeTab === 'feeding' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                Feeding Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['bottle', 'breast', 'solids'] as FeedingType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFeedingType(type)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize cursor-pointer transition-all ${
                      feedingType === type
                        ? 'bg-amber-500 text-stone-900 border-amber-500 shadow-xs'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {feedingType === 'bottle' && (
              <div className="p-4 bg-amber-50/40 rounded-2xl border border-amber-100 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-amber-950">Volume/Intake</span>
                  <span className="font-mono font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded text-sm select-none">
                    {bottleAmount} ml
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="280"
                  step="10"
                  value={bottleAmount}
                  onChange={(e) => setBottleAmount(Number(e.target.value))}
                  className="w-full h-1.5 bg-amber-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
                />
                <div className="flex justify-between text-[10px] text-amber-800 font-mono select-none">
                  <span>10 ml</span>
                  <span>100 ml</span>
                  <span>180 ml</span>
                  <span>280 ml</span>
                </div>
              </div>
            )}

            {feedingType === 'breast' && (
              <div className="p-4 bg-amber-50/40 rounded-2xl border border-amber-100 space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-amber-950 mb-2">Nursing Side selection</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['left', 'right', 'both'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => setBreastSide(side)}
                        className={`py-1.5 px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-all ${
                          breastSide === side
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        {side} Side
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-amber-950">Duration at Breast</span>
                    <span className="font-mono font-bold text-amber-900 text-xs text-right">
                      {breastDuration} mins
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="45"
                    step="1"
                    value={breastDuration}
                    onChange={(e) => setBreastDuration(Number(e.target.value))}
                    className="w-full h-1.5 bg-amber-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
                  />
                </div>
              </div>
            )}

            {feedingType === 'solids' && (
              <div className="p-4 bg-amber-50/40 rounded-2xl border border-amber-100 space-y-2">
                <span className="block text-xs font-semibold text-amber-950">Meal composition (Solids notes)</span>
                <input
                  type="text"
                  placeholder="e.g. Mashed banana, oatmeal mash, carrot soup"
                  value={solidsNotes}
                  onChange={(e) => setSolidsNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>
        )}

        {/* SLEEP TAB CONTENT */}
        {activeTab === 'sleep' && (
          <div className="space-y-4">
            {!activeSleepStart && (
              <button
                type="button"
                onClick={() => onToggleActiveSleep(new Date().toISOString())}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl flex items-center justify-center gap-2 font-display font-bold text-sm transition-all focus:outline-none shadow-xs cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                <span>Start Sleep Timer Now</span>
              </button>
            )}

            <div className="p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100 space-y-4">
              <span className="block text-xs font-bold text-indigo-950">Log Previous Sleep Details</span>
              
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-medium text-stone-600">Total Sleep Duration</span>
                  <span className="font-mono font-bold text-indigo-900 bg-indigo-100/80 px-2 py-0.5 rounded text-xs select-none">
                    {Math.floor(sleepDuration / 60)}h {sleepDuration % 60}m
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="480"
                  step="10"
                  value={sleepDuration}
                  onChange={(e) => setSleepDuration(Number(e.target.value))}
                  className="w-full h-1.5 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-650"
                />
                <div className="flex justify-between text-[10px] text-indigo-850 font-mono mt-1 select-none">
                  <span>10 mins</span>
                  <span>2 hours</span>
                  <span>4 hours</span>
                  <span>8 hours</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-600 mb-2">Sleep Comfort Quality</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['peaceful', 'restless', 'interrupted'] as SleepQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSleepQuality(q)}
                      className={`py-1.5 px-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer transition-all ${
                        sleepQuality === q
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-600 mb-1">Sleep Notes</span>
                <input
                  type="text"
                  placeholder="e.g. Put down sleepy, woke once for paci"
                  value={sleepNotes}
                  onChange={(e) => setSleepNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* DIAPER TAB CONTENT */}
        {activeTab === 'diaper' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                Diaper Condition
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['wet', 'dirty', 'mixed', 'dry'] as DiaperStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setDiaperStatus(status)}
                    className={`py-2 px-1 rounded-xl border text-xs font-semibold capitalize cursor-pointer transition-all ${
                      diaperStatus === status
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {(diaperStatus === 'dirty' || diaperStatus === 'mixed') && (
              <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100 space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-emerald-950 mb-2">Stool Color Selection</span>
                  <div className="grid grid-cols-2 gap-2">
                    {['Mustard Yellow', 'Dark Brown', 'Greenish Seep', 'Tan Speck'].map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setStoolColor(color)}
                        className={`text-xs px-2.5 py-1.5 rounded-lg border text-stone-700 transition-all cursor-pointer ${
                          stoolColor === color
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-400 font-bold'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <span className={`inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle ${
                          color.includes('Yellow') ? 'bg-amber-400' :
                          color.includes('Brown') ? 'bg-amber-900' :
                          color.includes('Green') ? 'bg-emerald-800' : 'bg-orange-200'
                        }`}></span>
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-emerald-950 mb-2">Consistency</span>
                  <div className="grid grid-cols-3 gap-2">
                    {['normal', 'watery', 'constipated'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setStoolConsistency(c as any)}
                        className={`py-1 px-1 text-[11px] rounded-lg border capitalize cursor-pointer transition-all ${
                          stoolConsistency === c
                            ? 'bg-emerald-200 text-emerald-900 border-emerald-300 font-bold'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-stone-500 mb-1">Observation Notes</span>
              <input
                type="text"
                placeholder="e.g. skin looks completely dry, applied rash paste"
                value={diaperNotes}
                onChange={(e) => setDiaperNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        )}

        {/* SUBMIT BUTTON */}
        <div className="pt-2">
          {(!activeSleepStart || activeTab !== 'sleep') && (
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3 rounded-2xl flex items-center justify-center gap-2 font-display font-bold text-sm transition-all focus:outline-none ${
                activeTab === 'feeding' ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 hover:text-white' :
                activeTab === 'sleep' ? 'bg-indigo-500 hover:bg-indigo-600 text-white' :
                'bg-emerald-500 hover:bg-emerald-600 text-white'
              } disabled:opacity-50 cursor-pointer`}
              id="btn_submit_event"
            >
              {isSubmitting ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Submitting & AI Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Log {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Event</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
