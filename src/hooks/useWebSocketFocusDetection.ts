import { useState, useCallback, useRef, useEffect } from 'react';
import { websocketService, type WebSocketConfig } from '../services/websocketService';
import type { FrameProcessResult, FocusMetrics, SessionStats } from '../types';

interface UseWebSocketFocusDetectionReturn {
  currentMetrics: FocusMetrics | null;
  sessionStats: SessionStats;
  isProcessing: boolean;
  isConnected: boolean;
  error: string | null;
  continuousMode: boolean;
  intervalSeconds: number;
  startDetection: (captureFrameFn: () => Blob | null) => void;
  stopDetection: () => void;
  resetSession: () => void;
  setContinuousMode: (enabled: boolean) => void;
  setIntervalSeconds: (seconds: number) => void;
}

export const useWebSocketFocusDetection = (): UseWebSocketFocusDetectionReturn => {
  const [currentMetrics, setCurrentMetrics] = useState<FocusMetrics | null>(null);
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    totalFocused: 0,
    totalDistracted: 0,
    totalNoFace: 0,
    focusPercentage: 0,
    currentStreak: 0,
    longestStreak: 0,
    startTime: 0,
    elapsedTime: 0,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [continuousMode, setContinuousModeState] = useState(false); // Default to interval mode
  const [intervalSeconds, setIntervalSecondsState] = useState(10.0); // Default to 10 seconds

  const frameIntervalRef = useRef<number | null>(null);
  const lastStatusRef = useRef<'Focused' | 'Distracted' | 'No Face' | null>(null);
  const currentStreakRef = useRef(0);
  const longestStreakRef = useRef(0);
  const statsRef = useRef(sessionStats);
  const captureFrameFnRef = useRef<(() => Blob | null) | null>(null);
  const frameRate = 100; // FPS for sending frames

  useEffect(() => {
    statsRef.current = sessionStats;
  }, [sessionStats]);

  // Update WebSocket service config when mode changes
  useEffect(() => {
    websocketService.updateConfig({
      continuousMode,
      intervalSeconds,
    });
  }, [continuousMode, intervalSeconds]);

  // Setup WebSocket event handlers
  useEffect(() => {
    const handleMessage = (result: FrameProcessResult) => {
      console.log('[useWebSocketFocusDetection] ✅ Received analysis result:', result);
      
      // Validate and normalize status
      const validStatuses = ['Focused', 'Distracted', 'No Face'] as const;
      let normalizedStatus: 'Focused' | 'Distracted' | 'No Face' = 'No Face';
      
      if (result.status && validStatuses.includes(result.status as any)) {
        normalizedStatus = result.status;
      } else {
        console.warn('[useWebSocketFocusDetection] ⚠️ Invalid status received:', result.status, 'Defaulting to "No Face"');
      }
      
      const metrics: FocusMetrics = {
        status: normalizedStatus,
        ear: result.ear,
        yaw: result.yaw,
        pitch: result.pitch,
        lighting: result.lighting_mean,
        emotion: {
          label: result.emotion_label,
          confidence: result.emotion_confidence || 0,
        },
        timestamp: Date.now(),
      };

      console.log('[useWebSocketFocusDetection] 📊 Setting metrics:', metrics);
      setCurrentMetrics(metrics);

      // Calculate frame duration based on processing mode
      const frameDuration = continuousMode 
        ? 1000 / frameRate 
        : intervalSeconds * 1000;
      const durationSeconds = frameDuration / 1000;

      setSessionStats((prev) => {
        const newStats = { ...prev };

        if (result.status === 'Focused') {
          newStats.totalFocused += durationSeconds;
          currentStreakRef.current += durationSeconds;
        } else if (result.status === 'Distracted') {
          newStats.totalDistracted += durationSeconds;
          if (currentStreakRef.current > longestStreakRef.current) {
            longestStreakRef.current = currentStreakRef.current;
          }
          currentStreakRef.current = 0;
        } else {
          newStats.totalNoFace += durationSeconds;
          if (currentStreakRef.current > longestStreakRef.current) {
            longestStreakRef.current = currentStreakRef.current;
          }
          currentStreakRef.current = 0;
        }

        newStats.currentStreak = Math.round(currentStreakRef.current);
        newStats.longestStreak = Math.round(longestStreakRef.current);

        const total = newStats.totalFocused + newStats.totalDistracted + newStats.totalNoFace;
        newStats.focusPercentage = total > 0 ? Math.round((newStats.totalFocused / total) * 100) : 0;
        newStats.elapsedTime = Math.round(total);

        newStats.totalFocused = Math.round(newStats.totalFocused);
        newStats.totalDistracted = Math.round(newStats.totalDistracted);
        newStats.totalNoFace = Math.round(newStats.totalNoFace);

        return newStats;
      });

      lastStatusRef.current = result.status;
      setError(null);
    };

    const handleError = (errorMessage: string) => {
      setError(errorMessage);
      console.error('WebSocket error:', errorMessage);
    };

    const handleClose = () => {
      setIsConnected(false);
      setIsProcessing(false);
    };

    websocketService.onMessage(handleMessage);
    websocketService.onError(handleError);
    websocketService.onClose(handleClose);

    return () => {
      websocketService.onMessage(() => {});
      websocketService.onError(() => {});
      websocketService.onClose(() => {});
    };
  }, [continuousMode, intervalSeconds, frameRate]);

  const sendFrame = useCallback(async () => {
    // Check connection status directly from service
    if (!websocketService.isConnected()) {
      console.warn('[useWebSocketFocusDetection] ⚠️ WebSocket not connected, skipping frame');
      return;
    }

    if (!captureFrameFnRef.current) {
      console.warn('[useWebSocketFocusDetection] ⚠️ No capture function available');
      return;
    }

    try {
      const blob = captureFrameFnRef.current();
      if (!blob) {
        console.warn('[useWebSocketFocusDetection] ⚠️ No blob captured from frame');
        return;
      }

      if (blob.size === 0) {
        console.warn('[useWebSocketFocusDetection] ⚠️ Empty blob captured');
        return;
      }

      console.log('[useWebSocketFocusDetection] 📸 Captured frame, sending to server...', {
        blobSize: blob.size,
        blobType: blob.type,
        continuousMode,
        intervalSeconds,
      });

      await websocketService.sendFrame(blob, {
        continuousMode,
        intervalSeconds,
      });
      
      console.log('[useWebSocketFocusDetection] ✅ Frame sent successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send frame';
      setError(errorMessage);
      console.error('[useWebSocketFocusDetection] ❌ Error sending frame:', err);
    }
  }, [continuousMode, intervalSeconds]);

  const startDetection = useCallback(async (captureFrameFn: () => Blob | null) => {
    if (isProcessing) {
      console.warn('[useWebSocketFocusDetection] Already processing, ignoring start request');
      return;
    }

    try {
      console.log('[useWebSocketFocusDetection] 🚀 Starting detection...', {
        continuousMode,
        intervalSeconds,
      });
      
      setError(null);
      setIsProcessing(true);
      captureFrameFnRef.current = captureFrameFn;

      // Connect WebSocket
      console.log('[useWebSocketFocusDetection] Connecting to WebSocket...');
      await websocketService.connect();
      
      // Verify connection
      if (!websocketService.isConnected()) {
        throw new Error('WebSocket connection failed');
      }
      
      setIsConnected(true);
      console.log('[useWebSocketFocusDetection] ✅ WebSocket connected and verified');

      // Send a test message to verify connection
      console.log('[useWebSocketFocusDetection] 🧪 Sending test message to verify connection...');
      try {
        websocketService.sendTestMessage();
        console.log('[useWebSocketFocusDetection] ✅ Test message sent successfully');
      } catch (err) {
        console.error('[useWebSocketFocusDetection] ❌ Test message failed:', err);
      }

      // Update config
      websocketService.updateConfig({
        continuousMode,
        intervalSeconds,
      });
      console.log('[useWebSocketFocusDetection] Config updated:', { continuousMode, intervalSeconds });

      // Start sending frames
      setSessionStats((prev) => ({
        ...prev,
        startTime: Date.now(),
      }));

      // Wait a bit to ensure video is ready
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Test frame capture function with retries
      console.log('[useWebSocketFocusDetection] Testing frame capture function...');
      let testBlob: Blob | null = null;
      let testAttempts = 0;
      const maxTestAttempts = 10;
      
      while (!testBlob && testAttempts < maxTestAttempts) {
        testAttempts++;
        console.log(`[useWebSocketFocusDetection] Test attempt ${testAttempts}/${maxTestAttempts}...`);
        
        if (!captureFrameFnRef.current) {
          console.error('[useWebSocketFocusDetection] ❌ Capture function is null!');
          throw new Error('Capture function not available');
        }
        
        testBlob = captureFrameFnRef.current();
        
        if (!testBlob) {
          console.warn(`[useWebSocketFocusDetection] ⚠️ Test frame capture returned null (attempt ${testAttempts})`);
          if (testAttempts < maxTestAttempts) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }
      }
      
      if (!testBlob) {
        console.error('[useWebSocketFocusDetection] ❌ Test frame capture failed after all attempts!');
        console.error('[useWebSocketFocusDetection] Debug info:', {
          hasCaptureFn: !!captureFrameFnRef.current,
        });
        // Don't throw error, just log warning and continue - video might not be ready yet
        console.warn('[useWebSocketFocusDetection] ⚠️ Continuing anyway, frames will be captured when video is ready');
      } else {
        console.log('[useWebSocketFocusDetection] ✅ Test frame capture successful:', {
          blobSize: testBlob.size,
          blobType: testBlob.type,
        });
      }

      // Send frames at the specified rate
      const interval = 1000 / frameRate;
      console.log(`[useWebSocketFocusDetection] 🎬 Starting frame capture at ${frameRate} FPS (interval: ${interval}ms)`);
      console.log(`[useWebSocketFocusDetection] Will send frames every ${interval}ms`);
      
      // Send first frame immediately
      console.log('[useWebSocketFocusDetection] 📤 Sending first frame immediately...');
      setTimeout(() => {
        sendFrame().catch(err => {
          console.error('[useWebSocketFocusDetection] ❌ Error sending first frame:', err);
        });
      }, 500);
      
      // Then set up interval
      console.log('[useWebSocketFocusDetection] Setting up interval...');
      frameIntervalRef.current = window.setInterval(() => {
        console.log('[useWebSocketFocusDetection] ⏰ Interval tick - sending frame...');
        sendFrame().catch(err => {
          console.error('[useWebSocketFocusDetection] ❌ Error sending frame in interval:', err);
        });
      }, interval);
      
      console.log('[useWebSocketFocusDetection] ✅ Frame capture interval started, interval ID:', frameIntervalRef.current);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start detection';
      setError(errorMessage);
      setIsProcessing(false);
      setIsConnected(false);
      console.error('[useWebSocketFocusDetection] ❌ Error starting detection:', err);
    }
  }, [isProcessing, continuousMode, intervalSeconds, sendFrame, frameRate]);

  const stopDetection = useCallback(() => {
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }

    websocketService.disconnect();
    setIsConnected(false);
    setIsProcessing(false);
    captureFrameFnRef.current = null;
  }, []);

  const resetSession = useCallback(() => {
    setSessionStats({
      totalFocused: 0,
      totalDistracted: 0,
      totalNoFace: 0,
      focusPercentage: 0,
      currentStreak: 0,
      longestStreak: 0,
      startTime: Date.now(),
      elapsedTime: 0,
    });
    currentStreakRef.current = 0;
    longestStreakRef.current = 0;
    setCurrentMetrics(null);
    setError(null);
  }, []);

  const setContinuousMode = useCallback((enabled: boolean) => {
    setContinuousModeState(enabled);
    if (isProcessing && isConnected) {
      websocketService.updateConfig({
        continuousMode: enabled,
        intervalSeconds,
      });
    }
  }, [isProcessing, isConnected, intervalSeconds]);

  const setIntervalSeconds = useCallback((seconds: number) => {
    const clampedSeconds = Math.max(0.5, Math.min(10, seconds)); // Clamp between 0.5 and 10 seconds
    setIntervalSecondsState(clampedSeconds);
    if (isProcessing && isConnected) {
      websocketService.updateConfig({
        continuousMode,
        intervalSeconds: clampedSeconds,
      });
    }
  }, [isProcessing, isConnected, continuousMode]);

  useEffect(() => {
    return () => {
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
      }
      websocketService.disconnect();
    };
  }, []);

  return {
    currentMetrics,
    sessionStats,
    isProcessing,
    isConnected,
    error,
    continuousMode,
    intervalSeconds,
    startDetection,
    stopDetection,
    resetSession,
    setContinuousMode,
    setIntervalSeconds,
  };
};

