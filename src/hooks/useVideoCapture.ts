import { useState, useRef, useCallback, useEffect } from 'react';

interface UseVideoCaptureReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  stream: MediaStream | null;
  isCapturing: boolean;
  error: string | null;
  startCapture: () => Promise<void>;
  stopCapture: () => void;
  captureFrame: () => Blob | null;
}

export const useVideoCapture = (): UseVideoCaptureReturn => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCapture = useCallback(async () => {
    try {
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }

      setStream(mediaStream);
      setIsCapturing(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to access camera';
      setError(errorMessage);
      console.error('Error accessing camera:', err);
    }
  }, []);

  const stopCapture = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCapturing(false);
  }, [stream]);

  const captureFrame = useCallback((): Blob | null => {
    // Detailed logging for debugging
    if (!videoRef.current) {
      console.warn('[useVideoCapture] ❌ videoRef.current is null');
      return null;
    }
    
    if (!canvasRef.current) {
      console.warn('[useVideoCapture] ❌ canvasRef.current is null');
      return null;
    }
    
    // Avoid relying solely on the `isCapturing` React state here because
    // callers may capture an older function reference before state updates
    // have propagated. Instead, infer capture readiness from the video
    // element and the media `stream`.
    if (!stream && !videoRef.current?.srcObject) {
      console.warn('[useVideoCapture] ❌ No active media stream');
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Check video dimensions
    if (!video.videoWidth || !video.videoHeight) {
      console.warn('[useVideoCapture] ⚠️ Video dimensions not available:', {
        width: video.videoWidth,
        height: video.videoHeight,
        readyState: video.readyState,
      });
      return null;
    }
    
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      console.warn('[useVideoCapture] ❌ Cannot get canvas context');
      return null;
    }

    // Check if video is ready (HAVE_ENOUGH_DATA = 4)
    if (video.readyState < video.HAVE_CURRENT_DATA) {
      console.warn('[useVideoCapture] ⚠️ Video not ready, readyState:', video.readyState, {
        HAVE_NOTHING: video.HAVE_NOTHING,
        HAVE_METADATA: video.HAVE_METADATA,
        HAVE_CURRENT_DATA: video.HAVE_CURRENT_DATA,
        HAVE_FUTURE_DATA: video.HAVE_FUTURE_DATA,
        HAVE_ENOUGH_DATA: video.HAVE_ENOUGH_DATA,
      });
      return null;
    }

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob synchronously
      const dataURL = canvas.toDataURL('image/jpeg', 0.8);
      
      if (!dataURL || dataURL === 'data:,') {
        console.error('[useVideoCapture] ❌ toDataURL returned empty or invalid data');
        return null;
      }
      
      const base64 = dataURL.split(',')[1];
      if (!base64) {
        console.error('[useVideoCapture] ❌ Failed to extract base64 from dataURL');
        return null;
      }
      
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'image/jpeg' });
      
      if (blob.size === 0) {
        console.error('[useVideoCapture] ❌ Created blob has zero size');
        return null;
      }
      
      console.log('[useVideoCapture] ✅ Frame captured:', {
        width: canvas.width,
        height: canvas.height,
        blobSize: blob.size,
        videoReadyState: video.readyState,
      });
      return blob;
    } catch (error) {
      console.error('[useVideoCapture] ❌ Error creating blob:', error);
      return null;
    }
  }, [isCapturing]);
  // NOTE: captureFrame should not depend only on `isCapturing` because the
  // hook consumer may store a reference to the function before React state
  // updates. We keep `isCapturing` in the dependency list to ensure the
  // function is regenerated when capturing state changes, but the readiness
  // checks above use the actual DOM `video` and `stream` instead of the
  // possibly-stale closure value.

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  return {
    videoRef,
    canvasRef,
    stream,
    isCapturing,
    error,
    startCapture,
    stopCapture,
    captureFrame,
  };
};
