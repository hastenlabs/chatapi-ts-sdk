export interface Room {
  room_id: string;
  type: 'dm' | 'group';
  name?: string;
  metadata?: string;
  last_seq: number;
  created_at: string;
}

export interface Bot {
  bot_id: string;
  name: string;
  /** OpenAI-compatible base URL (e.g. Gemini, OpenAI, Ollama, OpenRouter). */
  llm_base_url: string;
  /**
   * Name of the server-side environment variable that holds the LLM API key.
   * The key is never stored in the database.
   */
  llm_api_key_env: string;
  /** Model identifier passed to the LLM (e.g. "gemini-2.0-flash", "gpt-4o"). */
  model: string;
  /**
   * Optional. URL ChatAPI POSTs to before every LLM call.
   * Receives the incoming message and room history; must return { system_prompt }.
   */
  system_prompt_webhook?: string;
  created_at: string;
}

export interface CreateBotParams {
  name: string;
  /** OpenAI-compatible base URL. */
  llm_base_url: string;
  /**
   * Name of the environment variable on the ChatAPI server that holds the API key.
   * The key is never sent to the client or stored in the database.
   */
  llm_api_key_env: string;
  /** Model identifier (e.g. "gemini-2.0-flash", "gpt-4o", "llama3"). */
  model: string;
  /** Optional webhook for system prompt injection (RAG, personalisation, etc.). */
  system_prompt_webhook?: string;
}

export interface Message {
  message_id: string;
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

export interface HealthCheck {
  status: string;
  db_writable: boolean;
}

// Request/Response types
export interface CreateRoomParams {
  type: 'dm' | 'group';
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

export interface DeadLettersResponse {
  failed_messages: Array<{
    message_id: string;
    user_id: string;
    room_id: string;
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
  sender_id: string;
  content: string;
  seq: number;
}

export interface MessageStreamErrorEvent extends WSEvent {
  type: 'message.stream.error';
  room_id: string;
  message_id: string;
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
