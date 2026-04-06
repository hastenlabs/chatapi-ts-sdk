import {
  Room,
  Message,
  User,
  Bot,
  HealthCheck,
  NotificationSubscription,
  CreateRoomParams,
  CreateBotParams,
  SendMessageParams,
  GetMessagesParams,
  AckMessageParams,
  SendNotificationParams,
  DeadLettersResponse
} from './types';
import { ChatAPIConfig, ChatAPIError, AuthenticationError, ValidationError, RateLimitError, ServerError } from './config';

export class RESTClient {
  private config: ChatAPIConfig;

  constructor(config: ChatAPIConfig) {
    this.config = config;
  }

  // Update configuration
  updateConfig(config: Partial<ChatAPIConfig>): void {
    this.config = { ...this.config, ...config };
  }

  // Health check
  async health(): Promise<HealthCheck> {
    return this.request<HealthCheck>('/health', {
      method: 'GET',
      requiresAuth: false
    });
  }

  // Room operations
  async getRooms(): Promise<Room[]> {
    const result = await this.request<{ rooms: Room[] }>('/rooms', { method: 'GET' });
    return result.rooms;
  }

  async createRoom(params: CreateRoomParams): Promise<Room> {
    return this.request<Room>('/rooms', {
      method: 'POST',
      body: params
    });
  }

  async getRoom(roomId: string): Promise<Room> {
    return this.request<Room>(`/rooms/${roomId}`, {
      method: 'GET'
    });
  }

  async getRoomMembers(roomId: string): Promise<User[]> {
    const result = await this.request<{ members: User[] }>(`/rooms/${roomId}/members`, { method: 'GET' });
    return result.members;
  }

  async addMember(roomId: string, userId: string): Promise<void> {
    return this.request<void>(`/rooms/${roomId}/members`, {
      method: 'POST',
      body: { user_id: userId }
    });
  }

  // Bot operations
  async createBot(params: CreateBotParams): Promise<Bot> {
    return this.request<Bot>('/bots', { method: 'POST', body: params });
  }

  async listBots(): Promise<Bot[]> {
    const result = await this.request<{ bots: Bot[] }>('/bots', { method: 'GET' });
    return result.bots;
  }

  async getBot(botId: string): Promise<Bot> {
    return this.request<Bot>(`/bots/${botId}`, { method: 'GET' });
  }

  async deleteBot(botId: string): Promise<void> {
    return this.request<void>(`/bots/${botId}`, { method: 'DELETE' });
  }

  // Message operations
  async sendMessage(roomId: string, params: SendMessageParams): Promise<{ message_id: string; seq: number; created_at: string }> {
    const body: any = { content: params.content };
    if (params.meta !== undefined) {
      body.meta = typeof params.meta === 'string' ? params.meta : JSON.stringify(params.meta);
    }
    return this.request<{ message_id: string; seq: number; created_at: string }>(`/rooms/${roomId}/messages`, {
      method: 'POST',
      body
    });
  }

  async getMessages(roomId: string, params?: GetMessagesParams): Promise<Message[]> {
    const queryParams = new URLSearchParams();
    if (params?.after_seq !== undefined) queryParams.append('after_seq', params.after_seq.toString());
    if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    const url = query ? `/rooms/${roomId}/messages?${query}` : `/rooms/${roomId}/messages`;

    const result = await this.request<{ messages: Message[] }>(url, { method: 'GET' });
    return result.messages;
  }

  // Acknowledgment
  async acknowledgeMessage(params: AckMessageParams): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>('/acks', {
      method: 'POST',
      body: params
    });
  }

  // Notifications
  async sendNotification(params: SendNotificationParams): Promise<{ notification_id: string; created_at: string }> {
    return this.request<{ notification_id: string; created_at: string }>('/notify', {
      method: 'POST',
      body: params
    });
  }

  // Notification subscriptions
  async subscribe(topic: string): Promise<NotificationSubscription> {
    return this.request<NotificationSubscription>('/subscriptions', {
      method: 'POST',
      body: { topic }
    });
  }

  async unsubscribe(id: number): Promise<void> {
    return this.request<void>(`/subscriptions/${id}`, { method: 'DELETE' });
  }

  async listSubscriptions(): Promise<NotificationSubscription[]> {
    const result = await this.request<{ subscriptions: NotificationSubscription[] }>('/subscriptions', { method: 'GET' });
    return result.subscriptions;
  }

  // Admin endpoints
  async getDeadLetters(limit?: number): Promise<DeadLettersResponse> {
    const url = limit !== undefined ? `/admin/dead-letters?limit=${limit}` : '/admin/dead-letters';
    return this.request<DeadLettersResponse>(url, { method: 'GET' });
  }

  // Core request method
  private async request<T>(
    endpoint: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: any;
      requiresAuth?: boolean;
    }
  ): Promise<T> {
    const { method, body, requiresAuth = true } = options;

    const url = `${this.config.baseURL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (requiresAuth) {
      headers['Authorization'] = `Bearer ${this.config.token}`;
    }

    const requestOptions: RequestInit = {
      method,
      headers,
      signal: AbortSignal.timeout(this.config.timeout || 10000),
    };

    if (body) {
      requestOptions.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, requestOptions);

      if (!response.ok) {
        await this.handleErrorResponse(response);
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      if (error instanceof ChatAPIError) {
        throw error;
      }

      // Network or other errors
      throw new Error(`Request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async handleErrorResponse(response: Response): Promise<never> {
    let errorData: any = {};

    try {
      errorData = await response.json();
    } catch {
      // Ignore JSON parse errors
    }

    const message = errorData.error?.message || response.statusText || 'Request failed';
    const code = errorData.error?.code || 'UNKNOWN_ERROR';

    switch (response.status) {
      case 400:
        throw new ValidationError(message, errorData.error?.field, errorData);
      case 401:
        throw new AuthenticationError(message, errorData);
      case 429:
        const retryAfter = parseInt(response.headers.get('Retry-After') || '60');
        throw new RateLimitError(message, retryAfter, errorData);
      case 404:
        throw new ChatAPIError(message, 'NOT_FOUND', 404, errorData);
      default:
        if (response.status >= 500) {
          throw new ServerError(message, response.status, errorData);
        }
        throw new ChatAPIError(message, code, response.status, errorData);
    }
  }
}