import { ChatAPI } from '../src/index';
import { AuthenticationError } from '../src/config';

describe('ChatAPI SDK', () => {
  const config = {
    baseURL: 'https://api.chatapi.com',
    apiKey: 'test-api-key',
    userId: 'test-user'
  };

  describe('ChatAPI Constructor', () => {
    it('should create instance with config', () => {
      const chat = new ChatAPI(config);
      expect(chat).toBeInstanceOf(ChatAPI);
      expect(chat.getUserId()).toBe('test-user');
    });

    it('should allow updating user ID', () => {
      const chat = new ChatAPI(config);
      chat.setUserId('new-user');
      expect(chat.getUserId()).toBe('new-user');
    });
  });

  describe('Connection Management', () => {
    let chat: ChatAPI;

    beforeEach(() => {
      chat = new ChatAPI(config);
    });

    it('should start disconnected', () => {
      expect(chat.isConnected()).toBe(false);
    });

    // Note: Actual connection tests would require a test server
    // These are placeholder tests for the interface
    it('should have connect method', () => {
      expect(typeof chat.connect).toBe('function');
    });

    it('should have disconnect method', () => {
      expect(typeof chat.disconnect).toBe('function');
    });
  });

  describe('Event Handling', () => {
    let chat: ChatAPI;

    beforeEach(() => {
      chat = new ChatAPI(config);
    });

    it('should have event methods', () => {
      expect(typeof chat.on).toBe('function');
      expect(typeof chat.off).toBe('function');
    });

    it('should allow event listeners', () => {
      const mockHandler = jest.fn();
      chat.on('message', mockHandler);

      // Note: Actual event emission would require WebSocket connection
      expect(mockHandler).not.toHaveBeenCalled();
    });
  });

  describe('API Modules', () => {
    let chat: ChatAPI;

    beforeEach(() => {
      chat = new ChatAPI(config);
    });

    it('should have rooms API', () => {
      expect(chat.rooms).toBeDefined();
      expect(typeof chat.rooms.create).toBe('function');
      expect(typeof chat.rooms.get).toBe('function');
    });

    it('should have messages API', () => {
      expect(chat.messages).toBeDefined();
      expect(typeof chat.messages.send).toBe('function');
      expect(typeof chat.messages.get).toBe('function');
    });

    it('should have notifications API', () => {
      expect(chat.notifications).toBeDefined();
      expect(typeof chat.notifications.send).toBe('function');
    });
  });

  describe('Error Classes', () => {
    it('should export error classes', () => {
      const error = new AuthenticationError('Test error');
      expect(error).toBeInstanceOf(AuthenticationError);
      expect(error.code).toBe('AUTH_INVALID');
      expect(error.message).toBe('Test error');
    });
  });
});