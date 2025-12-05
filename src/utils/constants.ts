export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const API_KEY = import.meta.env.VITE_API_KEY || 'your_api_key_here';
export const FRAME_RATE = parseInt(import.meta.env.VITE_FRAME_RATE || '10', 10);
export const ENABLE_ALERTS = import.meta.env.VITE_ENABLE_ALERTS === 'true';

export const FOCUS_STATUS_COLORS = {
  Focused: '#10b981',
  Distracted: '#ef4444',
  'No Face': '#6b7280',
} as const;

export const EAR_THRESHOLD = 0.21;
export const YAW_THRESHOLD = 30;
export const PITCH_THRESHOLD = 25;
export const LIGHTING_MIN = 50;
export const LIGHTING_MAX = 200;

export const DISTRACTION_ALERT_DURATION = 30;
