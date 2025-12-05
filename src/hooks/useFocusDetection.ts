import { useState, useCallback, useRef, useEffect } from 'react';
import { apiService } from '../services/apiService';
import type { FrameProcessResult, FocusMetrics, SessionStats } from '../types';
import { FRAME_RATE } from '../utils/constants';

interface UseFocusDetectionReturn {
  currentMetrics: FocusMetrics | null;
  sessionStats: SessionStats;
  isProcessing: boolean;
  error: string | null;
  startDetection: (captureFrameFn: () => Blob | null) => void;
  stopDetection: () => void;
  resetSession: () => void;
}

export const useFocusDetection = (): UseFocusDetectionReturn => {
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
  const [error, setError] = useState<string | null>(null);

  const intervalRef = useRef<number | null>(null);
  const lastStatusRef = useRef<'Focused' | 'Distracted' | 'No Face' | null>(null);
  const currentStreakRef = useRef(0);
  const longestStreakRef = useRef(0);
  const statsRef = useRef(sessionStats);

  useEffect(() => {
    statsRef.current = sessionStats;
  }, [sessionStats]);

  const processFrame = useCallback(async (captureFrameFn: () => Blob | null) => {
    try {
      const blob = captureFrameFn();
      if (!blob) return;

      const formData = new FormData();
      formData.append('frame', blob, 'frame.jpg');

      const result: FrameProcessResult = await apiService.processFrame(formData);

      const metrics: FocusMetrics = {
        status: result.status,
        ear: result.ear,
        yaw: result.yaw,
        pitch: result.pitch,
        lighting: result.lighting_mean,
        emotion: {
          label: result.emotion_label,
          confidence: result.emotion_confidence,
        },
        timestamp: Date.now(),
      };

      setCurrentMetrics(metrics);

      const frameDuration = 1000 / FRAME_RATE;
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
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process frame';
      setError(errorMessage);
      console.error('Error processing frame:', err);
    }
  }, []);

  const startDetection = useCallback((captureFrameFn: () => Blob | null) => {
    if (intervalRef.current) return;

    setIsProcessing(true);
    setSessionStats((prev) => ({
      ...prev,
      startTime: Date.now(),
    }));

    const interval = window.setInterval(() => {
      processFrame(captureFrameFn);
    }, 1000 / FRAME_RATE);

    intervalRef.current = interval;
  }, [processFrame]);

  const stopDetection = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsProcessing(false);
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

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    currentMetrics,
    sessionStats,
    isProcessing,
    error,
    startDetection,
    stopDetection,
    resetSession,
  };
};
