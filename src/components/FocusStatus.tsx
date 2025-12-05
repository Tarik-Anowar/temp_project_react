import { CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import type { FocusMetrics } from '../types';
import { FOCUS_STATUS_COLORS } from '../utils/constants';

interface FocusStatusProps {
  metrics: FocusMetrics | null;
}

export const FocusStatus = ({ metrics }: FocusStatusProps) => {
  if (!metrics) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <HelpCircle className="w-24 h-24 mx-auto mb-4 text-gray-600" />
        <h3 className="text-2xl font-bold text-gray-400">Waiting for data...</h3>
        <p className="text-gray-500 mt-2">Start your session to begin tracking</p>
      </div>
    );
  }

  const statusConfig = {
    Focused: {
      icon: CheckCircle,
      color: FOCUS_STATUS_COLORS.Focused,
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20',
    },
    Distracted: {
      icon: XCircle,
      color: FOCUS_STATUS_COLORS.Distracted,
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
    },
    'No Face': {
      icon: HelpCircle,
      color: FOCUS_STATUS_COLORS['No Face'],
      bgColor: 'bg-gray-500/10',
      borderColor: 'border-gray-500/20',
    },
  };

  // Validate status and provide fallback
  const status = metrics.status || 'No Face';
  const validStatus = statusConfig[status as keyof typeof statusConfig];
  
  if (!validStatus) {
    console.error('[FocusStatus] Invalid status:', status, 'Available:', Object.keys(statusConfig));
    // Fallback to 'No Face' if status is invalid
    const fallbackConfig = statusConfig['No Face'];
    const FallbackIcon = fallbackConfig.icon;
    
    return (
      <div className={`${fallbackConfig.bgColor} ${fallbackConfig.borderColor} border-2 rounded-lg p-8 text-center transition-all duration-300`}>
        <FallbackIcon
          className="w-24 h-24 mx-auto mb-4 animate-pulse"
          style={{ color: fallbackConfig.color }}
        />
        <h3 className="text-3xl font-bold mb-2" style={{ color: fallbackConfig.color }}>
          NO FACE
        </h3>
        <p className="text-gray-400 text-sm">Invalid Status: {status}</p>
      </div>
    );
  }
  
  const config = validStatus;
  const Icon = config.icon;

  return (
    <div className={`${config.bgColor} ${config.borderColor} border-2 rounded-lg p-8 text-center transition-all duration-300`}>
      <Icon
        className="w-24 h-24 mx-auto mb-4 animate-pulse"
        style={{ color: config.color }}
      />
      <h3 className="text-3xl font-bold mb-2" style={{ color: config.color }}>
        {metrics.status.toUpperCase()}
      </h3>
      <p className="text-gray-400 text-sm">Current Status</p>
    </div>
  );
};
