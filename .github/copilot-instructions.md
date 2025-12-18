# ChatAPI TypeScript SDK - AI Coding Guidelines

## Project Architecture

This is a TypeScript SDK for ChatAPI, a multitenant real-time chat service. The architecture follows a dual-client pattern:

- **REST Client** (`rest-client.ts`): Handles HTTP API calls for rooms, messages, and notifications
- **WebSocket Client** (`websocket-client.ts`): Manages real-time messaging with auto-reconnection
- **Main SDK** (`index.ts`): Orchestrates REST/WebSocket clients and provides unified API

## Key Design Patterns

### 1. Dual Communication Channels
```typescript
// Always provide both REST and WebSocket methods for messaging
await chat.messages.send(roomId, content);  // REST
chat.sendMessage(roomId, content);          // WebSocket
```

### 2. Event-Driven Real-Time Features
```typescript
// Use discriminated union types for events
chat.on('message', (event: MessageEvent) => {
  // Handle message with full typing
  chat.acknowledgeMessage(event.room_id, event.seq);
});
```

### 3. Hierarchical Error Classes
```typescript
// Use specific error types, not generic Error
try {
  await chat.connect();
} catch (error) {
  if (error instanceof ConnectionError) {
    // Handle connection-specific issues
  } else if (error instanceof AuthenticationError) {
    // Handle auth failures
  }
}
```

### 4. Configuration Management
```typescript
// Config is mutable - update via methods, not direct assignment
const chat = new ChatAPI(config);
chat.setUserId('new-user');  // ✅ Correct
chat.setDisplayName('Alice Johnson');  // ✅ New: Set display name
// chat.config.userId = 'new-user';  // ❌ Avoid
```

### 5. Display Names & User Identity
```typescript
// SDK automatically includes display name in message meta
const chat = new ChatAPI({
  baseURL: 'https://api.chatapi.com',
  apiKey: 'key',
  userId: 'user_123',
  displayName: 'Alice Johnson'  // Human-readable name
});

// Extract display names from received messages
chat.on('message', (event) => {
  const displayName = chat.getSenderDisplayName(event);
  console.log(`${displayName}: ${event.content}`);
});
```

## Development Workflow

### Build Commands
```bash
npm run build      # Rollup bundling (CJS + ESM + types)
npm run dev        # Watch mode development
npm run typecheck  # TypeScript validation only
npm run test       # Jest test suite
npm run test:watch # Jest in watch mode
npm run lint       # ESLint with TypeScript rules
npm run lint:fix   # Auto-fix ESLint issues
npm run docs       # Generate TypeDoc documentation
```

### Testing Patterns
- Use Jest with `ts-jest` preset and `jsdom` environment
- Test public API interfaces, not internal implementations
- Mock WebSocket connections for unit tests
- Focus on error handling and edge cases
- Run tests before publishing: `npm run prepublishOnly`

### Code Organization
- **`/src/index.ts`**: Main SDK class and exports
- **`/src/config.ts`**: Configuration interfaces and error classes
- **`/src/types.ts`**: Generated types from OpenAPI spec
- **`/src/api.ts`**: REST API modules (rooms, messages, notifications)
- **`/src/rest-client.ts`**: HTTP client with error handling
- **`/src/websocket-client.ts`**: Real-time client with reconnection
- **`/examples/`**: Usage examples and integration tests

## API Design Principles

### 1. Consistent Method Signatures
```typescript
// Follow REST conventions: resource.action(params)
await chat.rooms.create({ type: 'group', members: [...] });
await chat.messages.send(roomId, content);
await chat.notifications.send(notificationParams);
```

### 2. Message Acknowledgment
```typescript
// Always acknowledge received messages for reliability
chat.on('message', (event) => {
  // Process message
  chat.acknowledgeMessage(event.room_id, event.seq);
});
```

### 3. Connection State Management
```typescript
// Check connection before WebSocket operations
if (chat.isConnected()) {
  chat.sendMessage(roomId, content);
}
```

## TypeScript Conventions

### 1. Strict Null Checks
- Use optional chaining: `config.userId?.toString()`
- Avoid `any` types - use proper unions or interfaces
- Leverage discriminated unions for event types
- Use `meta` field for extensible user information (display names, avatars)

### 2. Error Type Hierarchy
```typescript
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
// Specific errors extend base class with semantic meaning
```

### 3. Interface Design
```typescript
// Request/response types mirror API contracts
interface CreateRoomParams {
  type: 'dm' | 'group' | 'channel';
  members: string[];
  name?: string;
}

// Use meta field for rich user information
interface MessageWithDisplayName extends Message {
  meta?: {
    displayName?: string;
    avatar?: string;
    // ... extensible
  };
}
```

## WebSocket Patterns

### 1. Auto-Reconnection
- Client handles reconnection automatically with exponential backoff
- Configurable attempts (`reconnectAttempts`) and interval (`reconnectInterval`)
- Default: 5 attempts, starting at 1s delay, doubling each time

### 2. Heartbeat Mechanism
- Automatic ping/pong every 30s (configurable via `heartbeatInterval`)
- Prevents stale connections

### 3. Authentication
- API key in query params as fallback for browsers
- Headers used when supported (isomorphic-ws limitations noted)

### 4. Event Emission
```typescript
// Internal events use private emit method
private emit(event: ChatAPIEvent): void {
  const handlers = this.eventListeners.get(event.type);
  handlers?.forEach(handler => handler(event));
}
```

### 5. Message Types
```typescript
// Client-to-server messages
interface SendMessageData {
  room_id: string;
  content: string;
  meta?: any;
}
```

## Display Name Patterns

### 1. Configuration Setup
```typescript
// Include display name in initial config
const chat = new ChatAPI({
  baseURL: 'https://api.chatapi.com',
  apiKey: 'key',
  userId: 'user_123',
  displayName: 'Alice Johnson'
});
```

### 2. Automatic Meta Enrichment
```typescript
// SDK automatically adds display name to message meta
await chat.messages.send(roomId, 'Hello!');
// Meta includes: { displayName: 'Alice Johnson' }
```

### 3. Display Name Extraction
```typescript
// Helper method for consistent display name handling
chat.on('message', (event) => {
  const displayName = chat.getSenderDisplayName(event);
  console.log(`${displayName}: ${event.content}`);
});
```

### 4. Runtime Updates
```typescript
// Update display name during session
chat.setDisplayName('Alice J.');
// Affects all subsequent messages
```

## Build Configuration

### Rollup Setup
- Dual output: CommonJS + ES modules
- External dependencies: `isomorphic-ws`, `ws`
- TypeScript compilation with declarations
- Source maps for debugging

### TypeScript Config
- Target: ES2020 for modern environments
- Strict mode enabled
- JSX support for potential React integration
- Isolated modules for better bundling

## Testing Strategy

### Unit Tests
```typescript
describe('ChatAPI SDK', () => {
  // Test public API contracts
  it('should create instance with config', () => {
    const chat = new ChatAPI(config);
    expect(chat.getUserId()).toBe('test-user');
  });
});
```

### Integration Examples
- `/examples/index.ts` contains comprehensive usage patterns
- Covers connection, messaging, error handling
- Demonstrates real-world integration scenarios

## Security Considerations

### Authentication
- API key in `X-API-Key` header
- User ID in `X-User-Id` header (when available)
- WebSocket auth via query parameters as fallback

### Error Handling
- Never expose sensitive information in errors
- Use error codes for programmatic handling
- Rate limiting awareness with retry headers

## Common Pitfalls

1. **WebSocket vs REST Confusion**: REST for CRUD operations, WebSocket for real-time events
2. **Missing Acknowledgments**: Can cause message delivery issues
3. **Direct Config Mutation**: Use provided methods instead
4. **Event Handler Errors**: Wrap handlers in try-catch to prevent crashes
5. **Connection State Assumptions**: Always check `isConnected()` before WebSocket operations
6. **Display Name Handling**: Use `getSenderDisplayName()` helper instead of accessing `meta` directly
7. **Meta Field Overuse**: Keep meta lightweight - prefer typed config options over complex meta structures

## File Structure Reference

```
src/
├── index.ts           # Main SDK class
├── config.ts          # Configuration & errors
├── types.ts           # Generated API types
├── api.ts             # REST API modules
├── rest-client.ts     # HTTP client
├── websocket-client.ts # Real-time client
└── __tests__/         # Unit tests
```