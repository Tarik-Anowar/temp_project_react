import { Eye, Move, Lightbulb, Smile } from 'lucide-react';
import type { FocusMetrics } from '../types';

interface MetricsPanelProps {
  metrics: FocusMetrics | null;
}

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
  color: string;
  progress?: number;
}

const MetricCard = ({ icon, label, value, unit, color, progress }: MetricCardProps) => (
  <div className="bg-gray-800 rounded-lg p-4">
    <div className="flex items-center gap-3 mb-3">
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}20` }}>
        {icon}
      </div>
      <span className="text-gray-400 text-sm font-medium">{label}</span>
    </div>

    <div className="mb-2">
      <span className="text-2xl font-bold text-white">
        {typeof value === 'number' ? value.toFixed(2) : value}
      </span>
      {unit && <span className="text-gray-500 ml-1">{unit}</span>}
    </div>

    {progress !== undefined && (
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div
          className="h-2 rounded-full transition-all duration-300"
          style={{
            width: `${progress}%`,
            backgroundColor: color,
          }}
        />
      </div>
    )}
  </div>
);

export const MetricsPanel = ({ metrics }: MetricsPanelProps) => {
  if (!metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-gray-800 rounded-lg p-4 h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  const earProgress = metrics.ear ? Math.min((metrics.ear / 0.4) * 100, 100) : 0;
  const yawProgress = metrics.yaw ? Math.min((Math.abs(metrics.yaw) / 90) * 100, 100) : 0;
  const pitchProgress = metrics.pitch ? Math.min((Math.abs(metrics.pitch) / 90) * 100, 100) : 0;
  const lightingProgress = metrics.lighting ? Math.min((metrics.lighting / 255) * 100, 100) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <MetricCard
          icon={<Eye className="w-5 h-5 text-blue-400" />}
          label="Eye Aspect Ratio"
          value={metrics.ear ?? 'N/A'}
          color="#3b82f6"
          progress={earProgress}
        />

        <MetricCard
          icon={<Move className="w-5 h-5 text-purple-400" />}
          label="Yaw (Left/Right)"
          value={metrics.yaw ?? 'N/A'}
          unit="°"
          color="#a855f7"
          progress={yawProgress}
        />

        <MetricCard
          icon={<Move className="w-5 h-5 text-indigo-400" />}
          label="Pitch (Up/Down)"
          value={metrics.pitch ?? 'N/A'}
          unit="°"
          color="#6366f1"
          progress={pitchProgress}
        />

        <MetricCard
          icon={<Lightbulb className="w-5 h-5 text-yellow-400" />}
          label="Lighting Level"
          value={metrics.lighting ?? 'N/A'}
          color="#facc15"
          progress={lightingProgress}
        />
      </div>

      {metrics.emotion.label && (
        <div className="bg-gray-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-pink-500/20">
                <Smile className="w-5 h-5 text-pink-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm font-medium">Emotion Detected</p>
                <p className="text-xl font-bold text-white">{metrics.emotion.label}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-gray-400 text-sm">Confidence</p>
              <p className="text-2xl font-bold text-pink-400">
                {(metrics.emotion.confidence * 100).toFixed(0)}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
