import { ChatAPI } from '../src/index';
import { AuthenticationError, RateLimitError } from '../src/config';
import { MessageEvent, PresenceEvent, NotificationEvent, TypingEvent } from '../src/types';

// Basic setup and connection
async function basicExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'user123',
    displayName: 'Alice Johnson'  // Human-readable display name
  });

  try {
    // Connect to real-time service
    await chat.connect();
    console.log('Connected to ChatAPI');

    // Listen for messages with display names
    chat.on('message', (event: MessageEvent) => {
      const displayName = chat.getSenderDisplayName(event);
      console.log(`${displayName}: ${event.content}`);
    });
    });

    // Listen for presence updates
    chat.on('presence.update', (event: PresenceEvent) => {
      console.log(`${event.user_id} is ${event.status}`);
    });

  } catch (error) {
    console.error('Connection failed:', error);
  }
}

// Room management
async function roomExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'user123'
  });

  try {
    // Create a group chat
    const room = await chat.rooms.create({
      type: 'group',
      members: ['alice', 'bob', 'charlie'],
      name: 'Project Team'
    });

    console.log('Created room:', room);

    // Get room members
    const members = await chat.rooms.getMembers(room.room_id);
    console.log('Room members:', members);

  } catch (error) {
    console.error('Room operation failed:', error);
  }
}

// Messaging
async function messagingExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'user123',
    displayName: 'Alice Johnson'
  });

  const roomId = 'room_abc123';

  try {
    // Connect first
    await chat.connect();

    // Send a message (display name automatically included in meta)
    const result = await chat.messages.send(roomId, 'Hello, world!');
    console.log('Message sent:', result);

    // Get recent messages
    const messages = await chat.messages.get(roomId, { limit: 50 });
    messages.forEach(msg => {
      const displayName = chat.getSenderDisplayName(msg);
      console.log(`${displayName}: ${msg.content}`);
    });

    // Send via WebSocket (real-time)
    chat.sendMessage(roomId, 'Real-time message!');

    // Acknowledge messages
    chat.acknowledgeMessage(roomId, 42);

  } catch (error) {
    console.error('Messaging failed:', error);
  }
}

// Notifications
async function notificationExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'user123'
  });

  try {
    // Send a notification
    const result = await chat.notifications.send({
      topic: 'order.shipped',
      payload: {
        order_id: '12345',
        tracking_number: '1Z999AA1234567890'
      },
      targets: {
        user_ids: ['user456', 'user789'],
        room_id: 'room_notifications'
      }
    });

    console.log('Notification sent:', result);

    // Listen for notifications
    chat.on('notification', (event: NotificationEvent) => {
      console.log('Received notification:', event);
    });

  } catch (error) {
    console.error('Notification failed:', error);
  }
}

// Error handling
async function errorHandlingExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'invalid-key'
  });

  try {
    await chat.health();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      console.log('Authentication failed - check your API key');
    } else if (error instanceof RateLimitError) {
      console.log(`Rate limited - retry after ${error.retryAfter} seconds`);
    } else {
      console.log('Other error:', error);
    }
  }
}

// Complete chat application example
async function fullChatApp() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'current-user-id'
  });

  // Connect and set up event listeners
  await chat.connect();

  chat.on('message', handleNewMessage);
  chat.on('presence.update', handlePresenceUpdate);
  chat.on('typing', handleTypingIndicator);

  // Create or join a room
  const room = await chat.rooms.create({
    type: 'group',
    members: ['user1', 'user2'],
    name: 'Chat Room'
  });

  // Load message history
  const messages = await chat.messages.get(room.room_id, { limit: 100 });

  // Send messages
  function sendMessage(content: string) {
    chat.sendMessage(room.room_id, content);
  }

  // Handle incoming messages
  function handleNewMessage(event: MessageEvent) {
    // Add to UI
    addMessageToUI(event);
    // Acknowledge receipt
    chat.acknowledgeMessage(event.room_id, event.seq);
  }

  function handlePresenceUpdate(event: PresenceEvent) {
    updateUserPresence(event.user_id, event.status);
  }

  function handleTypingIndicator(event: TypingEvent) {
    showTypingIndicator(event.user_id, event.room_id, event.action);
  }

  // Placeholder UI functions (implement in your app)
  function addMessageToUI(event: MessageEvent) {
    console.log('Add message to UI:', event);
  }

  function updateUserPresence(userId: string, status: 'online' | 'offline') {
    console.log(`User ${userId} is ${status}`);
  }

  function showTypingIndicator(userId: string, roomId: string, action: 'start' | 'stop') {
    console.log(`User ${userId} ${action}ed typing in ${roomId}`);
  }
// Display name features
async function displayNameExample() {
  const chat = new ChatAPI({
    baseURL: 'https://api.chatapi.com',
    apiKey: 'your-api-key',
    userId: 'user123',
    displayName: 'Alice Johnson'
  });

  try {
    await chat.connect();

    // Display name is automatically included in messages
    await chat.messages.send('room_123', 'Hello with my display name!');

    // Update display name during session
    chat.setDisplayName('Alice J.');
    await chat.messages.send('room_123', 'Updated my display name!');

    // Handle incoming messages with display names
    chat.on('message', (event) => {
      const displayName = chat.getSenderDisplayName(event);
      console.log(`Message from ${displayName}: ${event.content}`);
    });

  } catch (error) {
    console.error('Display name example failed:', error);
  }
}

export {
  basicExample,
  roomExample,
  messagingExample,
  notificationExample,
  errorHandlingExample,
  fullChatApp,
  displayNameExample
};