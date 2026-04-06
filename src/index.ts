import { RESTClient } from './rest-client';
import { WebSocketClient } from './websocket-client';
import { RoomAPI, MessageAPI, BotAPI, NotificationAPI, SubscriptionAPI } from './api';
import { ChatAPIConfig, ChatAPIEvent, EventHandler } from './config';
import { HealthCheck } from './types';

export class ChatAPI {
  private config: ChatAPIConfig;
  private restClient: RESTClient;
  private wsClient: WebSocketClient;

  // API instances
  public rooms: RoomAPI;
  public messages: MessageAPI;
  public bots: BotAPI;
  public notifications: NotificationAPI;
  public subscriptions: SubscriptionAPI;

  constructor(config: ChatAPIConfig) {
    this.config = { ...config };

    this.restClient = new RESTClient(this.config);
    this.wsClient = new WebSocketClient(this.config);

    this.rooms = new RoomAPI(this.restClient);
    this.messages = new MessageAPI(this.restClient);
    this.messages.setDisplayName(this.config.displayName);
    this.bots = new BotAPI(this.restClient);
    this.notifications = new NotificationAPI(this.restClient);
    this.subscriptions = new SubscriptionAPI(this.restClient);
  }

  // Configuration management
  updateConfig(config: Partial<ChatAPIConfig>): void {
    this.config = { ...this.config, ...config };
    this.restClient.updateConfig(this.config);
    this.messages.setDisplayName(this.config.displayName);
  }

  setDisplayName(displayName: string): void {
    this.updateConfig({ displayName });
  }

  getDisplayName(): string | undefined {
    return this.config.displayName;
  }

  getSenderDisplayName(message: { sender_id: string; meta?: any }): string {
    return message.meta?.displayName || message.sender_id;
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
    const enriched: any = { ...meta };
    if (this.config.displayName && !enriched.displayName) {
      enriched.displayName = this.config.displayName;
    }
    this.wsClient.sendMessage(roomId, content, enriched);
  }

  acknowledgeMessage(roomId: string, seq: number): void {
    this.wsClient.acknowledgeMessage(roomId, seq);
  }

  sendTyping(roomId: string, action: 'start' | 'stop'): void {
    this.wsClient.sendTyping(roomId, action);
  }

  // Admin methods
  async getDeadLetters(limit?: number) {
    return this.restClient.getDeadLetters(limit);
  }
}

// Factory function for easier usage
export function createChatAPI(config: ChatAPIConfig): ChatAPI {
  return new ChatAPI(config);
}

// Re-export types for consumers
export type { ChatAPIConfig, ChatAPIEvent, EventHandler } from './config';
export type {
  Room, Bot, Message, User,
  CreateRoomParams, CreateBotParams,
  GetMessagesParams, SendMessageParams,
  MessageStreamStartEvent, MessageStreamDeltaEvent, MessageStreamEndEvent,
} from './types';
export { ConnectionState, ChatAPIError, AuthenticationError, ValidationError, ConnectionError } from './config';

export default ChatAPI;
