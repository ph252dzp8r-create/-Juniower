export type FeedingType = 'breast' | 'bottle' | 'solids';
export type DiaperStatus = 'wet' | 'dirty' | 'mixed' | 'dry';
export type SleepQuality = 'peaceful' | 'restless' | 'interrupted';

export interface BabyProfile {
  name: string;
  birthDate: string;
  birthWeight: string; // e.g. "3.2 kg" or "7 lbs 2 oz"
  notes?: string;
}

export interface SleepDetails {
  duration: number; // in minutes
  quality: SleepQuality;
  notes?: string;
}

export interface FeedingDetails {
  feedingType: FeedingType;
  amount?: number; // bottle feeding amount or breast selection
  breastSide?: 'left' | 'right' | 'both';
  duration?: number; // breast feeding duration in minutes
  notes?: string;
}

export interface DiaperDetails {
  status: DiaperStatus;
  color?: string; // e.g., "Mustard Yellow", "Greenish", "Brown"
  consistency?: 'normal' | 'watery' | 'constipated';
  notes?: string;
}

export interface LogEntry {
  id: string;
  type: 'sleep' | 'feeding' | 'diaper';
  timestamp: string; // ISO String
  details: SleepDetails | FeedingDetails | DiaperDetails;
  reasoning: string; // AI generated context reasoning on why this log/trend matters
}

export interface AlertThresholds {
  feedingIntervalHrs: number; // Alert if no feeding for X hours
  diaperIntervalHrs: number;  // Alert if no diaper change for X hours
  sleepThresholdHrs: number;   // Alert if sleeping for more than X hours
  enableInAppAlerts: boolean;
  enableBrowserPush: boolean;
}

export interface ParentAlert {
  id: string;
  type: 'feeding_due' | 'diaper_due' | 'oversleeping' | 'general';
  message: string;
  timestamp: string;
  isRead: boolean;
  severity: 'info' | 'warning' | 'critical';
}
