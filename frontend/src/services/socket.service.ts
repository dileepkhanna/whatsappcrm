import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private lifecycleBound = false;

  connect() {
    // Reuse the one socket: a second call while it is still connecting used to
    // open a duplicate connection (the double "connected" lines in the log).
    if (this.socket) {
      if (!this.socket.connected && !this.socket.active) this.socket.connect();
      return this.socket;
    }

    const token = localStorage.getItem('wacrm_token');
    if (!token) {
      console.warn('⚠️ No token found, skipping socket connection');
      return null;
    }

    const socketUrl = import.meta.env.VITE_API_URL || window.location.origin;
    
    console.log('🔌 Connecting to Socket.IO:', socketUrl);
    
    this.socket = io(socketUrl, {
      auth: { token },
      query: { token },          // send in both places — server reads either
      // Start on HTTP long-polling and upgrade to WebSocket when possible.
      // If the WebSocket upgrade fails (tunnels/proxies), it stays on polling
      // instead of dropping the connection.
      transports: ['polling', 'websocket'],
      extraHeaders: { 'ngrok-skip-browser-warning': 'true' },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      reconnectionAttempts: Infinity, // never give up while the page is open
    });

    this.setupEventListeners();
    this.bindLifecycle();
    
    return this.socket;
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket.IO connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket.IO disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      this.reconnectAttempts++;
      // Log the first few failures, then stay quiet while it keeps retrying.
      if (this.reconnectAttempts <= this.maxReconnectAttempts) {
        console.warn(`⚠️ Socket.IO connection error (attempt ${this.reconnectAttempts}), retrying:`, error.message);
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`✅ Socket.IO reconnected after ${attemptNumber} attempts`);
      this.reconnectAttempts = 0;
    });
  }

  // Reconnect immediately when the tab comes back or the network returns,
  // instead of waiting for the next backoff timer.
  private bindLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;
    const revive = () => {
      if (this.socket && !this.socket.connected && document.visibilityState === 'visible') {
        this.socket.connect();
      }
    };
    window.addEventListener('online', revive);
    document.addEventListener('visibilitychange', revive);
  }

  // Subscribe to new messages for a specific chat
  onNewMessage(chatId: string, callback: (message: any) => void) {
    if (!this.socket) {
      console.warn('⚠️ Socket not connected, cannot subscribe to messages');
      return;
    }

    console.log('📨 Subscribing to messages for chat:', chatId);
    
    // Listen for new messages
    this.socket.on(`new_message_${chatId}`, callback);
    this.socket.on('message.new', (data) => {
      if (data.chat_id === chatId) {
        callback(data);
      }
    });
  }

  // Unsubscribe from chat messages
  offNewMessage(chatId: string, callback: (message: any) => void) {
    if (!this.socket) return;
    
    console.log('📭 Unsubscribing from messages for chat:', chatId);
    this.socket.off(`new_message_${chatId}`, callback);
    this.socket.off('message.new', callback);
  }

  // Subscribe to chat list updates
  onChatUpdate(callback: (data: any) => void) {
    if (!this.socket) {
      console.warn('⚠️ Socket not connected, cannot subscribe to chat updates');
      return;
    }

    console.log('💬 Subscribing to chat updates');
    this.socket.on('chat.update', callback);
    this.socket.on('chat.new', callback);
    this.socket.on('request_update_chat_list', callback); // ✅ Listen for backend event
  }

  // Unsubscribe from chat list updates
  offChatUpdate(callback: (data: any) => void) {
    if (!this.socket) return;
    
    console.log('💬 Unsubscribing from chat updates');
    this.socket.off('chat.update', callback);
    this.socket.off('chat.new', callback);
    this.socket.off('request_update_chat_list', callback);
  }

  // Send typing indicator
  sendTyping(chatId: string, isTyping: boolean) {
    if (!this.socket?.connected) return;
    
    this.socket.emit('typing', { chatId, isTyping });
  }

  // Mark message as read
  markAsRead(chatId: string, messageId: string) {
    if (!this.socket?.connected) return;
    
    this.socket.emit('message.read', { chatId, messageId });
  }

  disconnect() {
    if (this.socket) {
      console.log('🔌 Disconnecting Socket.IO');
      this.socket.disconnect();
      this.socket = null;
    }
  }

  get isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getSocket(): Socket | null {
    return this.socket;
  }
}

// Export singleton instance
export const socketService = new SocketService();
