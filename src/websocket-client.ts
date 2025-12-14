import WebSocket from 'isomorphic-ws';
import {
  WSMessage,
  WSEvent,
  SendMessageData,
  AckMessageData,
  TypingData,
  MessageEvent,
  AckReceivedEvent,
  PresenceEvent,
  TypingEvent,
  NotificationEvent,
  ServerShutdownEvent
} from './types';
import { ChatAPIConfig, ConnectionState, ConnectionError, EventHandler, ChatAPIEvent } from './config';

export class WebSocketClient {
  private config: ChatAPIConfig;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private eventListeners: Map<string, Set<EventHandler>> = new Map();

  constructor(config: ChatAPIConfig) {
    this.config = config;
  }

  // Connection management
  async connect(): Promise<void> {
    if (this.connectionState === ConnectionState.CONNECTED) {
      return;
    }

    this.connectionState = ConnectionState.CONNECTING;

    try {
      await this.createConnection();
      this.connectionState = ConnectionState.CONNECTED;
      this.reconnectAttempts = 0;
      this.startHeartbeat();
    } catch (error) {
      this.connectionState = ConnectionState.FAILED;
      throw new ConnectionError(`Failed to connect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async disconnect(): Promise<void> {
    this.connectionState = ConnectionState.DISCONNECTED;
    this.clearTimers();

    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  // Event handling
  on<T extends ChatAPIEvent>(eventType: T['type'], handler: EventHandler<T>): void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, new Set());
    }
    this.eventListeners.get(eventType)!.add(handler as EventHandler);
  }

  off<T extends ChatAPIEvent>(eventType: T['type'], handler?: EventHandler<T>): void {
    const handlers = this.eventListeners.get(eventType);
    if (handlers) {
      if (handler) {
        handlers.delete(handler as EventHandler);
      } else {
        handlers.clear();
      }
    }
  }

  private emit(event: ChatAPIEvent): void {
    const handlers = this.eventListeners.get(event.type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error('Event handler error:', error);
        }
      });
    }
  }

  // Message sending
  sendMessage(roomId: string, content: string, meta?: any): void {
    this.send({
      type: 'send_message',
      data: { room_id: roomId, content, meta }
    });
  }

  acknowledgeMessage(roomId: string, seq: number): void {
    this.send({
      type: 'ack',
      data: { room_id: roomId, seq }
    });
  }

  sendTyping(roomId: string, action: 'start' | 'stop'): void {
    this.send({
      type: 'typing.' + action,
      data: { room_id: roomId }
    });
  }

  private send(message: WSMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      throw new ConnectionError('WebSocket is not connected');
    }
  }

  // Private methods
  private async createConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = this.config.baseURL.startsWith('https') ? 'wss' : 'ws';
      const url = new URL(this.config.baseURL);
      url.protocol = protocol;
      url.pathname = '/ws';

      // Add auth params (fallback for browsers that don't support headers)
      const params = new URLSearchParams();
      params.append('api_key', this.config.apiKey);
      if (this.config.userId) {
        params.append('user_id', this.config.userId);
      }
      url.search = params.toString();

      this.ws = new WebSocket(url.toString());

      // Set up auth headers if supported
      if (this.ws.readyState === WebSocket.CONNECTING) {
        // Note: isomorphic-ws doesn't support headers in constructor
        // Headers would be set in browser WebSocket API
      }

      const timeout = setTimeout(() => {
        if (this.ws) {
          this.ws.close();
        }
        reject(new ConnectionError('Connection timeout'));
      }, this.config.timeout || 10000);

      this.ws.onopen = () => {
        clearTimeout(timeout);
        resolve();
      };

      this.ws.onmessage = (event: WebSocket.MessageEvent) => {
        try {
          const message: WSEvent = JSON.parse(event.data.toString());
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onclose = (event: WebSocket.CloseEvent) => {
        this.handleClose(event.code, event.reason);
      };

      this.ws.onerror = (error: WebSocket.ErrorEvent) => {
        reject(new ConnectionError('WebSocket error'));
      };
    });
  }

  private handleMessage(event: WSEvent): void {
    // Emit the event to listeners
    this.emit(event as ChatAPIEvent);
  }

  private handleClose(code: number, reason: string): void {
    this.clearTimers();
    this.ws = null;

    if (this.connectionState === ConnectionState.CONNECTED) {
      // Unexpected disconnect, try to reconnect
      this.attemptReconnect();
    }
  }

  private attemptReconnect(): void {
    const maxAttempts = this.config.reconnectAttempts || 5;
    if (this.reconnectAttempts >= maxAttempts) {
      this.connectionState = ConnectionState.FAILED;
      return;
    }

    this.connectionState = ConnectionState.RECONNECTING;
    this.reconnectAttempts++;

    const delay = (this.config.reconnectInterval || 1000) * Math.pow(2, this.reconnectAttempts - 1);

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        // Reconnection failed, will try again
      }
    }, delay);
  }

  private startHeartbeat(): void {
    const interval = this.config.heartbeatInterval || 30000;
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.ping();
      }
    }, interval);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = undefined;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
  }
}