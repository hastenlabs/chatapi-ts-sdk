import { RESTClient } from './rest-client';
import {
  Room,
  Bot,
  Message,
  User,
  CreateRoomParams,
  CreateBotParams,
  GetMessagesParams,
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

  async addMember(roomId: string, userId: string): Promise<void> {
    return this.restClient.addMember(roomId, userId);
  }
}

export class MessageAPI {
  private displayName?: string;

  constructor(private restClient: RESTClient) {}

  setDisplayName(displayName: string | undefined): void {
    this.displayName = displayName;
  }

  async send(roomId: string, content: string, meta?: any): Promise<{ message_id: string; seq: number; created_at: string }> {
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

export class BotAPI {
  constructor(private restClient: RESTClient) {}

  async create(params: CreateBotParams): Promise<Bot> {
    return this.restClient.createBot(params);
  }

  async list(): Promise<Bot[]> {
    return this.restClient.listBots();
  }

  async get(botId: string): Promise<Bot> {
    return this.restClient.getBot(botId);
  }

  async delete(botId: string): Promise<void> {
    return this.restClient.deleteBot(botId);
  }
}
