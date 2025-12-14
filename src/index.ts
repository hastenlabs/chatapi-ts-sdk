import { RESTClient } from './rest-client';
import { WebSocketClient } from './websocket-client';
import { RoomAPI, MessageAPI, NotificationAPI } from './api';
import { ChatAPIConfig, ChatAPIEvent, EventHandler } from './config';
import { HealthCheck } from './types';

export class ChatAPI {
  private config: ChatAPIConfig;
  private restClient: RESTClient;
  private wsClient: WebSocketClient;

  // API instances
  public rooms: RoomAPI;
  public messages: MessageAPI;
  public notifications: NotificationAPI;

  constructor(config: ChatAPIConfig) {
    this.config = { ...config };

    this.restClient = new RESTClient(this.config);
    this.wsClient = new WebSocketClient(this.config);

    this.rooms = new RoomAPI(this.restClient);
    this.messages = new MessageAPI(this.restClient);
    this.notifications = new NotificationAPI(this.restClient);
  }

  // Configuration management
  updateConfig(config: Partial<ChatAPIConfig>): void {
    this.config = { ...this.config, ...config };
    this.restClient.updateConfig(this.config);
    // Note: WebSocket client would need recreation for config changes
  }

  setUserId(userId: string): void {
    this.updateConfig({ userId });
  }

  getUserId(): string | undefined {
    return this.config.userId;
  }

  // Connection management
  async connect(): Promise<void> {
    await this.wsClient.connect();
  }

  async disconnect(): Promise<void> {
    await this.wsClient.disconnect();
  }

  isConnected(): boolean {
    return this.wsClient.getConnectionState() === 'connected';
  }

  // Health check
  async health(): Promise<HealthCheck> {
    return this.restClient.health();
  }

  // Event handling
  on<T extends ChatAPIEvent>(eventType: T['type'], handler: EventHandler<T>): void {
    this.wsClient.on(eventType, handler);
  }

  off<T extends ChatAPIEvent>(eventType: T['type'], handler?: EventHandler<T>): void {
    this.wsClient.off(eventType, handler);
  }

  // Convenience methods for common WebSocket operations
  sendMessage(roomId: string, content: string, meta?: any): void {
    this.wsClient.sendMessage(roomId, content, meta);
  }

  acknowledgeMessage(roomId: string, seq: number): void {
    this.wsClient.acknowledgeMessage(roomId, seq);
  }

  sendTyping(roomId: string, action: 'start' | 'stop'): void {
    this.wsClient.sendTyping(roomId, action);
  }

  // Admin methods (if user has admin access)
  async getDeadLetters(tenantId: string, limit?: number) {
    return this.restClient.getDeadLetters(tenantId, limit);
  }
}

// Factory function for easier usage
export function createChatAPI(config: ChatAPIConfig): ChatAPI {
  return new ChatAPI(config);
}

// Default export
export default ChatAPI;
