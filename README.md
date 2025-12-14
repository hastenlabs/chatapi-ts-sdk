# ChatAPI TypeScript SDK

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

The official TypeScript SDK for ChatAPI - a lightweight, multitenant chat service with real-time messaging capabilities.

## Installation

```bash
npm install @hastenlabs/chatapi-sdk
```

## Quick Start

```typescript
import { ChatAPI } from '@@hastenlabs/chatapi-sdk';

// Initialize
const chat = new ChatAPI({
  baseURL: 'https://api.chatapi.com',
  apiKey: 'your-api-key',
  userId: 'current-user-id'
});

// Connect
await chat.connect();

// Listen for messages
chat.on('message', (event) => {
  console.log('New message:', event.content);
});

// Send a message
await chat.messages.send('room_123', 'Hello, world!');
```

## Features

- ✅ **Type-Safe**: Full TypeScript support
- ✅ **Real-Time**: WebSocket with auto-reconnection
- ✅ **REST API**: Complete HTTP client
- ✅ **Error Handling**: Comprehensive error types
- ✅ **Framework Agnostic**: Works anywhere

## API Overview

### Rooms
```typescript
const room = await chat.rooms.create({
  type: 'group',
  members: ['alice', 'bob'],
  name: 'Team Chat'
});
```

### Messages
```typescript
await chat.messages.send('room_123', 'Hello!');
const messages = await chat.messages.get('room_123', { limit: 50 });
```

### Real-Time Events
```typescript
chat.on('message', (event) => console.log(event));
chat.on('presence.update', (event) => console.log(event));
```

## Documentation

See the [ChatAPI Documentation](https://chatapi.byabasaija.com) for complete API reference and guides.

## License

MIT License - see [LICENSE](LICENSE) file for details.