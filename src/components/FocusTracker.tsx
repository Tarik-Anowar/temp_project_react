import { useState, useEffect } from 'react';
import { useVideoCapture } from '../hooks/useVideoCapture';
import { useWebSocketFocusDetection } from '../hooks/useWebSocketFocusDetection';
import { FocusStatus } from './FocusStatus';
import { MetricsPanel } from './MetricsPanel';
import { SessionStats } from './SessionStats';
import { FocusChart } from './FocusChart';
import { MetricsChart } from './MetricsChart';
import { AlertCircle, Camera, CameraOff, Activity, Wifi, WifiOff } from 'lucide-react';
import type { FocusMetrics } from '../types';

export const FocusTracker = () => {
  const {
    videoRef,
    canvasRef,
    isCapturing,
    error: cameraError,
    startCapture,
    stopCapture,
    captureFrame,
  } = useVideoCapture();

  const {
    currentMetrics,
    sessionStats,
    isProcessing,
    isConnected,
    error: processingError,
    continuousMode,
    intervalSeconds,
    startDetection,
    stopDetection,
    resetSession,
    setContinuousMode,
    setIntervalSeconds,
  } = useWebSocketFocusDetection();

  const [metricsHistory, setMetricsHistory] = useState<FocusMetrics[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (currentMetrics) {
      setMetricsHistory((prev) => [...prev, currentMetrics].slice(-100));
    }
  }, [currentMetrics]);

  const handleStart = async () => {
    console.log('[FocusTracker] 🚀 Starting session...');
    setMetricsHistory([]);
    
    try {
      await startCapture();
      console.log('[FocusTracker] ✅ Camera started, waiting for video to be ready...');
      
      // Wait for video to be ready before starting detection
      let attempts = 0;
      const maxAttempts = 25; // 5 seconds max wait
      
      const checkVideoReady = () => {
        attempts++;
        const video = videoRef.current;
        
        if (video && video.readyState >= 2) {
          console.log('[FocusTracker] ✅ Video is ready, starting detection...');
          startDetection(captureFrame);
        } else if (attempts < maxAttempts) {
          console.log(`[FocusTracker] ⏳ Video not ready yet (attempt ${attempts}/${maxAttempts}), waiting...`);
          setTimeout(checkVideoReady, 200);
        } else {
          console.warn('[FocusTracker] ⚠️ Video not ready after max attempts, starting anyway...');
          startDetection(captureFrame);
        }
      };
      
      setTimeout(checkVideoReady, 500);
    } catch (error) {
      console.error('[FocusTracker] ❌ Error starting session:', error);
    }
  };

  const handleStop = () => {
    stopDetection();
    stopCapture();
  };

  const handleReset = () => {
    resetSession();
    setMetricsHistory([]);
  };

  const error = cameraError || processingError;

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-500" />
              <h1 className="text-2xl font-bold">Focus Tracker</h1>
            </div>
            {isProcessing && (
              <div className="flex items-center gap-2 text-green-400">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-sm font-medium">Live Tracking</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video border border-gray-700">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
              />
              <canvas ref={canvasRef} className="hidden" />

              {!isCapturing && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                  <div className="text-center text-gray-400">
                    <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Camera not active</p>
                    <p className="text-sm mt-2">Start a session to begin tracking</p>
                  </div>
                </div>
              )}

              {currentMetrics && (
                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-3 h-3 rounded-full animate-pulse ${
                        currentMetrics.status === 'Focused'
                          ? 'bg-green-500'
                          : currentMetrics.status === 'Distracted'
                          ? 'bg-red-500'
                          : 'bg-gray-500'
                      }`}
                    />
                    <span className="text-white text-sm font-medium">
                      {currentMetrics.status}
                    </span>
                  </div>
                </div>
              )}

              {isCapturing && (
                <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-3 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    {isConnected ? (
                      <Wifi className="w-4 h-4 text-green-500" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-white text-xs">
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-500 font-medium">Error</p>
                    <p className="text-red-400 text-sm mt-1">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Processing Mode Settings */}
            {isCapturing && (
              <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-300">Processing Mode</h3>
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="text-xs text-gray-400 hover:text-gray-300"
                    aria-label={showSettings ? 'Hide settings' : 'Show settings'}
                  >
                    {showSettings ? 'Hide' : 'Show'} Settings
                  </button>
                </div>

                {showSettings && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-gray-300">Continuous Processing</label>
                      <button
                       type="button"
                        onClick={() => setContinuousMode(!continuousMode)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          continuousMode ? 'bg-green-600' : 'bg-gray-600'
                        }`}
                        aria-label={continuousMode ? 'Disable continuous mode' : 'Enable continuous mode'}
                        {...(continuousMode ? { 'aria-pressed': true as const } : { 'aria-pressed': false as const })}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            continuousMode ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {!continuousMode && (
                      <div>
                        <label htmlFor="interval-slider" className="block text-sm text-gray-300 mb-2">
                          Interval: {intervalSeconds.toFixed(1)} seconds
                        </label>
                        <input
                          id="interval-slider"
                          type="range"
                          min="0.5"
                          max="10"
                          step="0.5"
                          value={intervalSeconds}
                          onChange={(e) => setIntervalSeconds(parseFloat(e.target.value))}
                          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                          aria-label="Processing interval in seconds"
                        />
                        <div className="flex justify-between text-xs text-gray-400 mt-1">
                          <span>0.5s</span>
                          <span>10s</span>
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-gray-400 pt-2 border-t border-gray-700">
                      {continuousMode ? (
                        <p>Processing all frames in real-time (~10 FPS)</p>
                      ) : (
                        <p>Processing snapshots every {intervalSeconds.toFixed(1)} seconds</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              {!isCapturing ? (
                <button
                  onClick={handleStart}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Camera className="w-5 h-5" />
                  Start Session
                </button>
              ) : (
                <>
                  <button
                    onClick={handleStop}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <CameraOff className="w-5 h-5" />
                    Stop Session
                  </button>
                  <button
                    onClick={handleReset}
                    className="bg-gray-700 hover:bg-gray-600 text-white py-3 px-6 rounded-lg font-medium transition-colors"
                  >
                    Reset Stats
                  </button>
                </>
              )}
            </div>

            <FocusChart metricsHistory={metricsHistory} />
            <MetricsChart metricsHistory={metricsHistory} />
          </div>

          <div className="space-y-6">
            <FocusStatus metrics={currentMetrics} />
            <MetricsPanel metrics={currentMetrics} />
            <SessionStats stats={sessionStats} />
          </div>
        </div>
      </main>
    </div>
  );
};
