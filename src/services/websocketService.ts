import { API_BASE_URL, API_KEY } from '../utils/constants';
import type { FrameProcessResult } from '../types';

export interface WebSocketConfig {
  continuousMode: boolean;
  intervalSeconds: number;
}

export interface WebSocketMessage {
  frame: string; // base64 encoded image
  api_key: string;
  continuous_mode: boolean;
  interval_seconds: number;
}

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private url: string;
  private config: WebSocketConfig;
  private onMessageCallback: ((data: FrameProcessResult) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onCloseCallback: (() => void) | null = null;
  private isConnecting = false;

  constructor(config: WebSocketConfig = { continuousMode: false, intervalSeconds: 10.0 }) {
    // Convert http:// to ws:// and https:// to wss://
    const wsUrl = API_BASE_URL.replace(/^http/, 'ws');
    this.url = `${wsUrl}/ws/focus-detection`;
    this.config = config;
    console.log('[WebSocketService] Initialized with config:', config);
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      if (this.isConnecting) {
        reject(new Error('Connection already in progress'));
        return;
      }

      this.isConnecting = true;

      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          console.log('[WebSocketService] ✅ WebSocket connected to', this.url);
          resolve();
        };

        this.ws.onmessage = (event) => {
          console.log('[WebSocketService] 📨 Message received from server:', {
            dataType: typeof event.data,
            dataLength: event.data?.length || 0,
            preview: typeof event.data === 'string' ? event.data.substring(0, 100) : 'binary',
          });
          
          try {
            const data = JSON.parse(event.data);
            console.log('[WebSocketService] ✅ Parsed message:', data);
            
            if (data.error) {
              console.error('[WebSocketService] ❌ Server error:', data.error);
              if (this.onErrorCallback) {
                this.onErrorCallback(data.error);
              }
              return;
            }

            // Convert server response to FrameProcessResult format
            const result: FrameProcessResult = {
              status: data.status,
              ear: data.ear,
              yaw: data.yaw,
              pitch: data.pitch,
              lighting_mean: data.lighting_mean,
              emotion_label: data.emotion_label,
              emotion_confidence: data.emotion_confidence,
              timestamp: data.timestamp,
            };

            console.log('[WebSocketService] 📊 Analysis result:', {
              status: result.status,
              ear: result.ear,
              yaw: result.yaw,
              pitch: result.pitch,
              emotion: result.emotion_label,
              timestamp: result.timestamp,
            });

            if (this.onMessageCallback) {
              this.onMessageCallback(result);
            }
          } catch (error) {
            console.error('[WebSocketService] ❌ Error parsing message:', error);
            console.error('[WebSocketService] Raw data:', event.data);
            if (this.onErrorCallback) {
              this.onErrorCallback('Failed to parse server response');
            }
          }
        };

        this.ws.onerror = (error) => {
          this.isConnecting = false;
          console.error('WebSocket error:', error);
          if (this.onErrorCallback) {
            this.onErrorCallback('WebSocket connection error');
          }
          reject(error);
        };

        this.ws.onclose = () => {
          this.isConnecting = false;
          console.log('[WebSocketService] WebSocket disconnected');
          
          if (this.onCloseCallback) {
            this.onCloseCallback();
          }

          // Attempt to reconnect if not manually closed
          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => {
              console.log(`[WebSocketService] Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
              this.connect().catch(() => {
                // Reconnection failed, will retry on next close
              });
            }, this.reconnectDelay * this.reconnectAttempts);
          }
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  sendTestMessage(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('[WebSocketService] Cannot send test message - WebSocket not connected');
      return;
    }
    
    const testMessage = JSON.stringify({
      type: 'test',
      message: 'Connection test',
      timestamp: new Date().toISOString(),
    });
    
    console.log('[WebSocketService] 🧪 Sending test message:', testMessage);
    this.ws.send(testMessage);
  }

  sendFrame(frameBlob: Blob, config?: Partial<WebSocketConfig>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        const error = new Error(`WebSocket is not connected. ReadyState: ${this.ws?.readyState}`);
        console.error('[WebSocketService]', error.message);
        reject(error);
        return;
      }

      console.log('[WebSocketService] 📖 Reading frame blob...', {
        blobSize: frameBlob.size,
        blobType: frameBlob.type,
      });

      const reader = new FileReader();
      
      reader.onloadend = () => {
        try {
          const base64String = reader.result as string;
          if (!base64String) {
            throw new Error('FileReader returned empty result');
          }
          
          console.log('[WebSocketService] ✅ FileReader completed, base64 length:', base64String.length);
          
          // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
          const base64Data = base64String.split(',')[1] || base64String;
          
          if (!base64Data || base64Data.length === 0) {
            throw new Error('Empty base64 data after processing');
          }

          const currentConfig = { ...this.config, ...config };
          const message: WebSocketMessage = {
            frame: base64Data,
            api_key: API_KEY,
            continuous_mode: currentConfig.continuousMode,
            interval_seconds: currentConfig.intervalSeconds,
          };

          const messageStr = JSON.stringify(message);
          console.log('[WebSocketService] 📤 Preparing to send frame:', {
            frameBase64Length: base64Data.length,
            messageSize: messageStr.length,
            continuousMode: currentConfig.continuousMode,
            intervalSeconds: currentConfig.intervalSeconds,
            wsReadyState: this.ws?.readyState,
            hasApiKey: !!API_KEY,
            apiKeyLength: API_KEY?.length || 0,
          });

          if (!this.ws) {
            throw new Error('WebSocket instance is null');
          }
          
          if (this.ws.readyState !== WebSocket.OPEN) {
            throw new Error(`WebSocket not open. ReadyState: ${this.ws.readyState} (OPEN=${WebSocket.OPEN})`);
          }
          
          console.log('[WebSocketService] 🚀 Actually sending message now...');
          this.ws.send(messageStr);
          console.log('[WebSocketService] ✅ Message sent successfully!');
          resolve();
        } catch (error) {
          console.error('[WebSocketService] ❌ Error in onloadend handler:', error);
          reject(error);
        }
      };

      reader.onerror = (event) => {
        console.error('[WebSocketService] ❌ FileReader error:', event);
        reject(new Error('Failed to read frame blob'));
      };

      reader.onabort = () => {
        console.error('[WebSocketService] ❌ FileReader aborted');
        reject(new Error('FileReader aborted'));
      };

      try {
        reader.readAsDataURL(frameBlob);
        console.log('[WebSocketService] 📖 Started reading blob as data URL...');
      } catch (error) {
        console.error('[WebSocketService] ❌ Error starting FileReader:', error);
        reject(error);
      }
    });
  }

  updateConfig(config: Partial<WebSocketConfig>): void {
    this.config = { ...this.config, ...config };
  }

  onMessage(callback: (data: FrameProcessResult) => void): void {
    this.onMessageCallback = callback;
  }

  onError(callback: (error: string) => void): void {
    this.onErrorCallback = callback;
  }

  onClose(callback: () => void): void {
    this.onCloseCallback = callback;
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnection
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getReadyState(): number {
    return this.ws?.readyState ?? WebSocket.CLOSED;
  }
}

export const websocketService = new WebSocketService();

