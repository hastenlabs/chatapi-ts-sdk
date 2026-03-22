import { RESTClient } from './rest-client';
import { WebSocketClient } from './websocket-client';
import { RoomAPI, MessageAPI, NotificationAPI, SubscriptionAPI } from './api';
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
  public subscriptions: SubscriptionAPI;

  constructor(config: ChatAPIConfig) {
    this.config = { ...config };

    this.restClient = new RESTClient(this.config);
    this.wsClient = new WebSocketClient(this.config);

    this.rooms = new RoomAPI(this.restClient);
    this.messages = new MessageAPI(this.restClient);
    this.messages.setDisplayName(this.config.displayName);
    this.notifications = new NotificationAPI(this.restClient);
    this.subscriptions = new SubscriptionAPI(this.restClient);
  }

  // Configuration management
  updateConfig(config: Partial<ChatAPIConfig>): void {
    this.config = { ...this.config, ...config };
    this.restClient.updateConfig(this.config);
    this.messages.setDisplayName(this.config.displayName);
    // Note: WebSocket client would need recreation for config changes
  }

  setUserId(userId: string): void {
    this.updateConfig({ userId });
  }

  getUserId(): string | undefined {
    return this.config.userId;
  }

  setDisplayName(displayName: string): void {
    this.updateConfig({ displayName });
  }

  getDisplayName(): string | undefined {
    return this.config.displayName;
  }

  // Display name helper for messages
  getSenderDisplayName(message: { sender_id: string; meta?: any }): string {
    return message.meta?.displayName || message.sender_id;
  }

  // Private method to enrich meta with display name
  private enrichMeta(userMeta?: any): any {
    const enriched: any = { ...userMeta };
    if (this.config.displayName && !enriched.displayName) {
      enriched.displayName = this.config.displayName;
    }
    return enriched;
  }

  // Connection management
  async connect(): Promise<void> {
    // Browsers can't set WebSocket headers — provide a token fetcher so
    // both the initial connect and all reconnects get a fresh token automatically
    if (typeof window !== 'undefined') {
      this.wsClient.setTokenProvider(async () => {
        const { token } = await this.restClient.getWSToken();
        return token;
      });
    }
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
    const enrichedMeta = this.enrichMeta(meta);
    this.wsClient.sendMessage(roomId, content, enrichedMeta);
  }

  acknowledgeMessage(roomId: string, seq: number): void {
    this.wsClient.acknowledgeMessage(roomId, seq);
  }

  sendTyping(roomId: string, action: 'start' | 'stop'): void {
    this.wsClient.sendTyping(roomId, action);
  }

  // Admin methods (if user has admin access)
  async getDeadLetters(limit?: number) {
    return this.restClient.getDeadLetters(limit);
  }
}

// Factory function for easier usage
export function createChatAPI(config: ChatAPIConfig): ChatAPI {
  return new ChatAPI(config);
}

// Default export
export default ChatAPI;