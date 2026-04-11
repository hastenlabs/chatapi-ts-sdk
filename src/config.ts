import {
  MessageEvent,
  AckReceivedEvent,
  PresenceEvent,
  TypingEvent,
  ServerShutdownEvent,
  ConnectionOpenEvent,
  ConnectionLostEvent,
  ConnectionReconnectingEvent,
  ConnectionFailedEvent,
  MessageStreamStartEvent,
  MessageStreamDeltaEvent,
  MessageStreamEndEvent,
  MessageStreamErrorEvent,
} from './types';

// Configuration
export interface ChatAPIConfig {
  baseURL: string;
  token: string;
  displayName?: string;
  reconnectAttempts?: number;
  reconnectInterval?: number;
  heartbeatInterval?: number;
  timeout?: number;
}

// Error classes
export class ChatAPIError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly details?: any;

  constructor(message: string, code: string, statusCode?: number, details?: any) {
    super(message);
    this.name = 'ChatAPIError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ConnectionError extends ChatAPIError {
  constructor(message: string, details?: any) {
    super(message, 'CONNECTION_FAILED', undefined, details);
    this.name = 'ConnectionError';
  }
}

export class AuthenticationError extends ChatAPIError {
  constructor(message: string, details?: any) {
    super(message, 'AUTH_INVALID', 401, details);
    this.name = 'AuthenticationError';
  }
}

export class ValidationError extends ChatAPIError {
  constructor(message: string, field?: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, { field, ...details });
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends ChatAPIError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number, details?: any) {
    super(message, 'RATE_LIMITED', 429, details);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

export class ServerError extends ChatAPIError {
  constructor(message: string, statusCode: number, details?: any) {
    super(message, 'SERVER_ERROR', statusCode, details);
    this.name = 'ServerError';
  }
}

export class NetworkError extends ChatAPIError {
  constructor(message: string, details?: any) {
    super(message, 'NETWORK_ERROR', undefined, details);
    this.name = 'NetworkError';
  }
}

// Event types union
export type ChatAPIEvent =
  | MessageEvent
  | AckReceivedEvent
  | PresenceEvent
  | TypingEvent
  | ServerShutdownEvent
  | MessageStreamStartEvent
  | MessageStreamDeltaEvent
  | MessageStreamEndEvent
  | MessageStreamErrorEvent
  | ConnectionOpenEvent
  | ConnectionLostEvent
  | ConnectionReconnectingEvent
  | ConnectionFailedEvent;

// Event handler type
export type EventHandler<T = ChatAPIEvent> = (event: T) => void;

// Connection states
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed'
}
