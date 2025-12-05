import { useVideoCapture } from '../hooks/useVideoCapture';
import { useWebSocketFocusDetection } from '../hooks/useWebSocketFocusDetection';
import { AlertCircle, Camera, CameraOff, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';

export const VideoCapture = () => {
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

  const [showSettings, setShowSettings] = useState(false);

  const handleStart = async () => {
    console.log('[VideoCapture] 🚀 Starting session...');
    
    try {
      await startCapture();
      console.log('[VideoCapture] ✅ Camera started, waiting for video to be ready...');
      
      // Wait for video to be ready before starting detection
      let attempts = 0;
      const maxAttempts = 25; // 5 seconds max wait
      
      const checkVideoReady = () => {
        attempts++;
        const video = videoRef.current;
        
        if (video && video.readyState >= 2) {
          console.log('[VideoCapture] ✅ Video is ready, starting detection...');
          startDetection(captureFrame);
        } else if (attempts < maxAttempts) {
          console.log(`[VideoCapture] ⏳ Video not ready yet (attempt ${attempts}/${maxAttempts}), waiting...`);
          setTimeout(checkVideoReady, 200);
        } else {
          console.warn('[VideoCapture] ⚠️ Video not ready after max attempts, starting anyway...');
          startDetection(captureFrame);
        }
      };
      
      setTimeout(checkVideoReady, 500);
    } catch (error) {
      console.error('[VideoCapture] ❌ Error starting session:', error);
    }
  };

  const handleStop = () => {
    stopDetection();
    stopCapture();
  };

  const error = cameraError || processingError;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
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
              <p>Camera not active</p>
            </div>
          </div>
        )}

        {currentMetrics && (
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-lg">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full animate-pulse"
                style={{
                  backgroundColor:
                    currentMetrics.status === 'Focused'
                      ? '#10b981'
                      : currentMetrics.status === 'Distracted'
                      ? '#ef4444'
                      : '#6b7280',
                }}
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
              onClick={resetSession}
              className="bg-gray-700 hover:bg-gray-600 text-white py-3 px-6 rounded-lg font-medium transition-colors"
            >
              Reset Stats
            </button>
          </>
        )}
      </div>
    </div>
  );
};
