// @/config.ts
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3000';

// Media configuration
export const MEDIA_CONFIG = {
  maxImageSize: 5 * 1024 * 1024, // 5MB
  maxVideoSize: 20 * 1024 * 1024, // 20MB
  maxAudioSize: 10 * 1024 * 1024, // 10MB
  maxDocumentSize: 15 * 1024 * 1024, // 15MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif'],
  allowedVideoTypes: ['video/mp4', 'video/quicktime'],
  allowedAudioTypes: ['audio/mpeg', 'audio/wav', 'audio/aac'],
  allowedDocumentTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'
  ]
};

// Socket events
export const SOCKET_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  JOIN: 'join',
  NEW_MESSAGE: 'newMessage',
  SEND_MESSAGE: 'sendMessage',
  MESSAGE_STATUS_UPDATE: 'messageStatusUpdate',
  TYPING: 'typing',
  STOP_TYPING: 'stopTyping',
  MESSAGES_READ: 'messagesRead',
  CHAT_CREATED: 'chatCreated',
  GROUP_CREATED: 'groupCreated',
  USER_ONLINE: 'userOnline',
  USER_OFFLINE: 'userOffline'
};

// Query keys for TanStack Query
export const QUERY_KEYS = {
  CHATS: 'chats',
  MESSAGES: 'messages',
  GROUPS: 'groups',
  USERS: 'users',
  PROFILE: 'profile'
};