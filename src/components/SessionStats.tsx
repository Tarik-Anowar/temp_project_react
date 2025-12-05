import { Clock, Target, TrendingUp, Zap } from 'lucide-react';
import type { SessionStats as SessionStatsType } from '../types';
import { formatDuration, calculatePercentage } from '../utils/helpers';

interface SessionStatsProps {
  stats: SessionStatsType;
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  subtitle?: string;
}

const StatCard = ({ icon, label, value, color, subtitle }: StatCardProps) => (
  <div className="bg-gray-800 rounded-lg p-4">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}20` }}>
        {icon}
      </div>
      <span className="text-gray-400 text-sm font-medium">{label}</span>
    </div>
    <p className="text-2xl font-bold text-white mb-1">{value}</p>
    {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
  </div>
);

export const SessionStats = ({ stats }: SessionStatsProps) => {
  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm font-medium mb-1">Session Duration</p>
            <p className="text-4xl font-bold text-white">
              {formatDuration(stats.elapsedTime)}
            </p>
          </div>
          <Clock className="w-12 h-12 text-white/50" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Target className="w-5 h-5 text-green-400" />}
          label="Focused Time"
          value={formatDuration(stats.totalFocused)}
          color="#10b981"
        />

        <StatCard
          icon={<TrendingUp className="w-5 h-5 text-red-400" />}
          label="Distracted Time"
          value={formatDuration(stats.totalDistracted)}
          color="#ef4444"
        />

        <StatCard
          icon={<Zap className="w-5 h-5 text-yellow-400" />}
          label="Current Streak"
          value={formatDuration(stats.currentStreak)}
          color="#facc15"
        />

        <StatCard
          icon={<Zap className="w-5 h-5 text-orange-400" />}
          label="Longest Streak"
          value={formatDuration(stats.longestStreak)}
          color="#f97316"
        />
      </div>

      <div className="bg-gray-800 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Focus Distribution</h3>
          <span className="text-3xl font-bold text-green-400">
            {stats.focusPercentage}%
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-400">Focused</span>
              <span className="text-green-400 font-medium">
                {calculatePercentage(
                  stats.totalFocused,
                  stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                )}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${calculatePercentage(
                    stats.totalFocused,
                    stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                  )}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-400">Distracted</span>
              <span className="text-red-400 font-medium">
                {calculatePercentage(
                  stats.totalDistracted,
                  stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                )}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-red-500 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${calculatePercentage(
                    stats.totalDistracted,
                    stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                  )}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-400">No Face Detected</span>
              <span className="text-gray-400 font-medium">
                {calculatePercentage(
                  stats.totalNoFace,
                  stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                )}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-gray-500 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${calculatePercentage(
                    stats.totalNoFace,
                    stats.totalFocused + stats.totalDistracted + stats.totalNoFace
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
