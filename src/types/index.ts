export interface FrameProcessResult {
  status: 'Focused' | 'Distracted' | 'No Face';
  ear: number | null;
  yaw: number | null;
  pitch: number | null;
  lighting_mean: number | null;
  emotion_label: string | null;
  emotion_confidence: number;
  timestamp: string;
}

export interface Session {
  session_id: string;
  start_time: string;
  end_time?: string;
  total_duration: number;
  duration_seconds: number;
}

export interface FocusMetrics {
  status: 'Focused' | 'Distracted' | 'No Face';
  ear: number | null;
  yaw: number | null;
  pitch: number | null;
  lighting: number | null;
  emotion: {
    label: string | null;
    confidence: number;
  };
  timestamp: number;
}

export interface SessionStats {
  totalFocused: number;
  totalDistracted: number;
  totalNoFace: number;
  focusPercentage: number;
  currentStreak: number;
  longestStreak: number;
  startTime: number;
  elapsedTime: number;
}

export interface TodaySummary {
  date: string;
  total_sessions: number;
  total_duration: number;
  average_duration: number;
}

export interface WeeklySummary {
  week_start: string;
  total_sessions: number;
  total_duration: number;
  daily_breakdown: Array<{
    date: string;
    sessions: number;
    duration: number;
  }>;
}

export interface Trend {
  timestamp: string;
  value: number;
}

export interface TrackerStatus {
  is_running: boolean;
  current_session?: Session;
}

export interface RecentEvent {
  timestamp: string;
  event_type: 'focus' | 'distraction' | 'no_face';
  duration: number;
}
