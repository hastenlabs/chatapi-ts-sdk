// Generated types from OpenAPI specification
export interface Room {
  room_id: string;
  tenant_id: string;
  type: 'dm' | 'group' | 'channel';
  name?: string;
  unique_key?: string;
  metadata?: string;
  last_seq: number;
  created_at: string;
}

export interface Bot {
  bot_id: string;
  name: string;
  mode: 'llm' | 'external';
  provider?: string;
  model?: string;
  system_prompt?: string;
  created_at: string;
}

export interface CreateBotParams {
  name: string;
  mode: 'llm' | 'external';
  provider?: string;
  base_url?: string;
  model?: string;
  api_key?: string;
  system_prompt?: string;
  max_context?: number;
}

export interface Message {
  message_id: string;
  tenant_id: string;
  chatroom_id: string;
  sender_id: string;
  seq: number;
  content: string;
  meta?: any;
  created_at: string;
}

export interface User {
  user_id: string;
  role?: string;
  joined_at?: string;
}

export interface Notification {
  notification_id: string;
  tenant_id: string;
  topic: string;
  payload: any;
  created_at: string;
}

export interface HealthCheck {
  status: string;
  service: string;
  uptime: string;
  db_writable: boolean;
}

export interface NotificationSubscription {
  id: number;
  tenant_id: string;
  subscriber_id: string;
  topic: string;
  endpoint?: string;
  metadata?: string;
  created_at: string;
}

// Request/Response types
export interface CreateRoomParams {
  type: 'dm' | 'group' | 'channel';
  members: string[];
  name?: string;
  metadata?: string;
}

export interface SendMessageParams {
  content: string;
  meta?: any;
}

export interface GetMessagesParams {
  after_seq?: number;
  limit?: number;
}

export interface AckMessageParams {
  room_id: string;
  seq: number;
}

export interface SendNotificationParams {
  topic: string;
  payload: any;
  targets: {
    user_ids?: string[];
    room_id?: string;
    topic_subscribers?: boolean;
  };
}

export interface DeadLettersResponse {
  failed_messages: Array<{
    message_id: string;
    user_id: string;
    room_id: string;
    attempts: number;
    last_attempt_at: string;
    error: string;
  }>;
  failed_notifications: Array<{
    notification_id: string;
    topic: string;
    attempts: number;
    last_attempt_at: string;
    error: string;
  }>;
}

// WebSocket event types
export interface WSMessage {
  type: string;
  data: any;
}

export interface WSEvent {
  type: string;
  data: any;
}

export interface MessageEvent extends WSEvent {
  type: 'message';
  room_id: string;
  seq: number;
  message_id: string;
  sender_id: string;
  content: string;
  meta?: string;
  created_at: string;
}

export interface AckReceivedEvent extends WSEvent {
  type: 'ack.received';
  room_id: string;
  seq: number;
  user_id: string;
}

export interface PresenceEvent extends WSEvent {
  type: 'presence.update';
  user_id: string;
  status: 'online' | 'offline';
}

export interface TypingEvent extends WSEvent {
  type: 'typing';
  room_id: string;
  user_id: string;
  action: 'start' | 'stop';
}

export interface NotificationEvent extends WSEvent {
  type: 'notification';
  notification_id: string;
  topic: string;
  payload: string; // JSON string
  timestamp: number;
}

export interface ServerShutdownEvent extends WSEvent {
  type: 'server.shutdown';
  reconnect_after_ms: number;
}

export interface MessageStreamStartEvent extends WSEvent {
  type: 'message.stream.start';
  room_id: string;
  message_id: string;
  sender_id: string;
}

export interface MessageStreamDeltaEvent extends WSEvent {
  type: 'message.stream.delta';
  room_id: string;
  message_id: string;
  delta: string;
}

export interface MessageStreamEndEvent extends WSEvent {
  type: 'message.stream.end';
  room_id: string;
  message_id: string;
  content: string;
  seq: number;
}

export interface ConnectionOpenEvent {
  type: 'connection.open';
}

export interface ConnectionLostEvent {
  type: 'connection.lost';
}

export interface ConnectionReconnectingEvent {
  type: 'connection.reconnecting';
  attempt: number;
}

export interface ConnectionFailedEvent {
  type: 'connection.failed';
}

// Client to server WebSocket messages
export interface SendMessageData {
  room_id: string;
  content: string;
  meta?: any;
}

export interface AckMessageData {
  room_id: string;
  seq: number;
}

export interface TypingData {
  room_id: string;
  action: 'start' | 'stop';
}