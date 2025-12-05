import { API_BASE_URL, API_KEY } from '../utils/constants';
import type {
  FrameProcessResult,
  Session,
  TodaySummary,
  WeeklySummary,
  Trend,
  TrackerStatus,
  RecentEvent,
} from '../types';

class APIService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {
      'X-API-Key': API_KEY,
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  async processFrame(formData: FormData): Promise<FrameProcessResult> {
    const response = await fetch(`${API_BASE_URL}/api/process-frame`, {
      method: 'POST',
      headers: {
        'X-API-Key': API_KEY,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  async getSessions(): Promise<Session[]> {
    const data = await this.request<{ sessions: Session[] }>('/sessions');
    return data.sessions || [];
  }

  async getTodaySummary(): Promise<TodaySummary> {
    return this.request('/summary/today');
  }

  async getWeeklySummary(): Promise<WeeklySummary> {
    return this.request('/summary/week');
  }

  async getTrends(minutes: number = 60): Promise<Trend[]> {
    return this.request(`/trends?minutes=${minutes}`);
  }

  async getRecentEvents(minutes: number = 90): Promise<RecentEvent[]> {
    return this.request(`/events/recent?minutes=${minutes}`);
  }

  async startTracker(): Promise<void> {
    return this.request('/tracker/start', { method: 'POST' });
  }

  async stopTracker(): Promise<void> {
    return this.request('/tracker/stop', { method: 'POST' });
  }

  async getTrackerStatus(): Promise<TrackerStatus> {
    return this.request('/tracker/status');
  }

  async healthCheck(): Promise<{ status: string }> {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.json();
  }
}

export const apiService = new APIService();
