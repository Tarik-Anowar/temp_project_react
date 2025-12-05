import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { FocusMetrics } from '../types';

interface MetricsChartProps {
  metricsHistory: FocusMetrics[];
  maxDataPoints?: number;
}

export const MetricsChart = ({ metricsHistory, maxDataPoints = 50 }: MetricsChartProps) => {
  const chartData = useMemo(() => {
    const recentMetrics = metricsHistory.slice(-maxDataPoints);
    return recentMetrics.map((metric, index) => ({
      time: index,
      ear: metric.ear ?? undefined,
      yaw: metric.yaw !== null ? Math.abs(metric.yaw) : undefined,
      pitch: metric.pitch !== null ? Math.abs(metric.pitch) : undefined,
      lighting: metric.lighting !== null ? metric.lighting / 2.55 : undefined,
    }));
  }, [metricsHistory, maxDataPoints]);

  if (chartData.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <p className="text-gray-400">No data to display yet. Start tracking to see charts.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Metrics Trends</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="time"
            stroke="#9ca3af"
            label={{ value: 'Time', position: 'insideBottom', offset: -5, fill: '#9ca3af' }}
          />
          <YAxis
            stroke="#9ca3af"
            label={{ value: 'Value', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '0.5rem',
            }}
            labelStyle={{ color: '#9ca3af' }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="ear"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            name="EAR (x100)"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="yaw"
            stroke="#a855f7"
            strokeWidth={2}
            dot={false}
            name="Yaw (abs)"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="pitch"
            stroke="#6366f1"
            strokeWidth={2}
            dot={false}
            name="Pitch (abs)"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="lighting"
            stroke="#facc15"
            strokeWidth={2}
            dot={false}
            name="Lighting (%)"
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="text-gray-500 text-xs mt-2">
        * EAR values multiplied by 100 for visualization. Lighting normalized to percentage.
      </p>
    </div>
  );
};
