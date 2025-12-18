import { RESTClient } from './rest-client';
import {
  Room,
  Message,
  User,
  Notification,
  CreateRoomParams,
  SendMessageParams,
  GetMessagesParams,
  SendNotificationParams
} from './types';

export class RoomAPI {
  constructor(private restClient: RESTClient) {}

  async create(params: CreateRoomParams): Promise<Room> {
    return this.restClient.createRoom(params);
  }

  async get(roomId: string): Promise<Room> {
    return this.restClient.getRoom(roomId);
  }

  async getMembers(roomId: string): Promise<User[]> {
    return this.restClient.getRoomMembers(roomId);
  }

  // Higher-level convenience methods
  async join(roomId: string): Promise<void> {
    // Note: Join logic would depend on your backend implementation
    // This is a placeholder for room membership management
    throw new Error('Join method not implemented - depends on backend room membership logic');
  }

  async leave(roomId: string): Promise<void> {
    // Note: Leave logic would depend on your backend implementation
    throw new Error('Leave method not implemented - depends on backend room membership logic');
  }
}

export class MessageAPI {
  private displayName?: string;

  constructor(private restClient: RESTClient) {}

  setDisplayName(displayName: string | undefined): void {
    this.displayName = displayName;
  }

  async send(roomId: string, content: string, meta?: any): Promise<{ message_id: string; seq: number; created_at: string }> {
    // Auto-enrich meta with display name if available
    const enrichedMeta = this.displayName ? { displayName: this.displayName, ...meta } : meta;
    return this.restClient.sendMessage(roomId, { content, meta: enrichedMeta });
  }

  async get(roomId: string, params?: GetMessagesParams): Promise<Message[]> {
    return this.restClient.getMessages(roomId, params);
  }

  async acknowledge(roomId: string, seq: number): Promise<{ success: boolean }> {
    return this.restClient.acknowledgeMessage({ room_id: roomId, seq });
  }
}

export class NotificationAPI {
  constructor(private restClient: RESTClient) {}

  async send(params: SendNotificationParams): Promise<{ notification_id: string; created_at: string }> {
    return this.restClient.sendNotification(params);
  }

  // Subscription methods (if implemented on backend)
  async subscribe(topic: string): Promise<void> {
    throw new Error('Subscribe method not implemented - depends on backend notification subscriptions');
  }

  async unsubscribe(topic: string): Promise<void> {
    throw new Error('Unsubscribe method not implemented - depends on backend notification subscriptions');
  }
}