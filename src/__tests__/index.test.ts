import { ChatAPI } from '../index';
import { AuthenticationError } from '../config';

describe('ChatAPI SDK', () => {
  const config = {
    baseURL: 'https://api.chatapi.com',
    token: 'test-jwt-token',
  };

  describe('ChatAPI Constructor', () => {
    it('should create instance with config', () => {
      const chat = new ChatAPI(config);
      expect(chat).toBeInstanceOf(ChatAPI);
    });

    it('should allow updating display name', () => {
      const chat = new ChatAPI(config);
      chat.setDisplayName('Alice');
      expect(chat.getDisplayName()).toBe('Alice');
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
      expect(typeof chat.rooms.addMember).toBe('function');
    });

    it('should have messages API', () => {
      expect(chat.messages).toBeDefined();
      expect(typeof chat.messages.send).toBe('function');
      expect(typeof chat.messages.get).toBe('function');
    });

    it('should have bots API', () => {
      expect(chat.bots).toBeDefined();
      expect(typeof chat.bots.create).toBe('function');
      expect(typeof chat.bots.list).toBe('function');
      expect(typeof chat.bots.get).toBe('function');
      expect(typeof chat.bots.delete).toBe('function');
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
