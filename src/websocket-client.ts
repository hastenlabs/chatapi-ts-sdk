import WebSocket from 'isomorphic-ws';
import { WSMessage, WSEvent } from './types';
import { ChatAPIConfig, ConnectionState, ConnectionError, EventHandler, ChatAPIEvent } from './config';

export class WebSocketClient {
  private config: ChatAPIConfig;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private eventListeners: Map<string, Set<EventHandler>> = new Map();
  private tokenProvider?: () => Promise<string>;

  constructor(config: ChatAPIConfig) {
    this.config = config;
  }

  setTokenProvider(fn: () => Promise<string>): void {
    this.tokenProvider = fn;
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
      this.emit({ type: 'connection.open' });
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

      const isBrowser = typeof window !== 'undefined';

      const proceed = (token?: string) => {
        if (isBrowser) {
          if (!token) {
            return reject(new ConnectionError('No WS token available'));
          }
          url.searchParams.set('token', token);
        } else {
          if (this.config.userId) {
            url.searchParams.set('user_id', this.config.userId);
          }
        }

        const wsOptions = isBrowser ? undefined : {
          headers: { 'X-API-Key': this.config.apiKey }
        };

        this.ws = new WebSocket(url.toString(), undefined, wsOptions as any);

        const timeout = setTimeout(() => {
          if (this.ws) this.ws.close();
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
          } catch {
            console.error('Failed to parse WebSocket message');
          }
        };

        this.ws.onclose = () => {
          clearTimeout(timeout);
          this.handleClose();
        };

        this.ws.onerror = () => {
          reject(new ConnectionError('WebSocket error'));
        };
      };

      if (isBrowser && this.tokenProvider) {
        this.tokenProvider()
          .then(token => proceed(token))
          .catch(err => reject(new ConnectionError(`Failed to fetch WS token: ${err instanceof Error ? err.message : err}`)));
      } else {
        proceed();
      }
    });
  }

  private handleMessage(event: WSEvent): void {
    this.emit(event as ChatAPIEvent);
  }

  private handleClose(): void {
    this.clearTimers();
    this.ws = null;

    if (this.connectionState === ConnectionState.CONNECTED) {
      this.emit({ type: 'connection.lost' });
      this.attemptReconnect();
    }
  }

  private attemptReconnect(): void {
    const maxAttempts = this.config.reconnectAttempts || 10;
    if (this.reconnectAttempts >= maxAttempts) {
      this.connectionState = ConnectionState.FAILED;
      this.emit({ type: 'connection.failed' });
      return;
    }

    this.connectionState = ConnectionState.RECONNECTING;
    this.reconnectAttempts++;

    const delay = Math.min(
      (this.config.reconnectInterval || 1000) * Math.pow(2, this.reconnectAttempts - 1),
      30000,
    );

    this.emit({ type: 'connection.reconnecting', attempt: this.reconnectAttempts });

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
      } catch {
        // connect() failed — schedule another attempt
        this.attemptReconnect();
      }
    }, delay);
  }

  private startHeartbeat(): void {
    const interval = this.config.heartbeatInterval || 30000;
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        // Browser WebSocket does not expose ping frames. Send an application-level
        // ping instead — the server recognises this type and resets its read deadline.
        this.ws.send(JSON.stringify({ type: 'ping' }));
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
