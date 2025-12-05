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

interface FocusChartProps {
  metricsHistory: FocusMetrics[];
  maxDataPoints?: number;
}

export const FocusChart = ({ metricsHistory, maxDataPoints = 50 }: FocusChartProps) => {
  const chartData = useMemo(() => {
    const recentMetrics = metricsHistory.slice(-maxDataPoints);
    return recentMetrics.map((metric, index) => ({
      time: index,
      status: metric.status === 'Focused' ? 1 : metric.status === 'Distracted' ? 0 : 0.5,
      ear: metric.ear ?? undefined,
      yaw: metric.yaw !== null ? Math.abs(metric.yaw) : undefined,
      pitch: metric.pitch !== null ? Math.abs(metric.pitch) : undefined,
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
      <h3 className="text-lg font-semibold text-white mb-4">Focus Timeline</h3>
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
            label={{ value: 'Status', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
            domain={[0, 1]}
            ticks={[0, 0.5, 1]}
            tickFormatter={(value) => {
              if (value === 1) return 'Focused';
              if (value === 0) return 'Distracted';
              return 'No Face';
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '0.5rem',
            }}
            labelStyle={{ color: '#9ca3af' }}
            formatter={(value: number) => {
              if (value === 1) return ['Focused', 'Status'];
              if (value === 0) return ['Distracted', 'Status'];
              return ['No Face', 'Status'];
            }}
          />
          <Line
            type="stepAfter"
            dataKey="status"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            name="Focus Status"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
