import { RESTClient } from './rest-client';
import {
  Room,
  Message,
  User,
  NotificationSubscription,
  CreateRoomParams,
  GetMessagesParams,
  SendNotificationParams
} from './types';

export class RoomAPI {
  constructor(private restClient: RESTClient) {}

  async list(): Promise<Room[]> {
    return this.restClient.getRooms();
  }

  async create(params: CreateRoomParams): Promise<Room> {
    return this.restClient.createRoom(params);
  }

  async get(roomId: string): Promise<Room> {
    return this.restClient.getRoom(roomId);
  }

  async getMembers(roomId: string): Promise<User[]> {
    return this.restClient.getRoomMembers(roomId);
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
}

export class SubscriptionAPI {
  constructor(private restClient: RESTClient) {}

  async subscribe(topic: string): Promise<NotificationSubscription> {
    return this.restClient.subscribe(topic);
  }

  async unsubscribe(id: number): Promise<void> {
    return this.restClient.unsubscribe(id);
  }

  async list(): Promise<NotificationSubscription[]> {
    return this.restClient.listSubscriptions();
  }
}