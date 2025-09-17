// @/types.ts
export type Message = {
  _id: string;
  content?: string;
  sender: string;
  recipient?: string;
  group?: string;
  media?: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    name?: string;
    size?: number;
  };
  createdAt: string;
  updatedAt?: string;
  status: 'sent' | 'delivered' | 'read';
  replyTo?: string;
};

export type Chat = {
  _id: string;
  participants: string[];
  isGroup: boolean;
  groupName?: string;
  groupAdmin?: string;
  groupImage?: string;
  lastMessage?: Message;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
};

export type Group = {
  _id: string;
  name: string;
  participants: string[];
  admin: string;
  image?: string;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  _id: string;
  email: string;
  name?: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
  lastSeen?: string;
};

export type MediaType = 'image' | 'video' | 'audio' | 'document';

export type SocketEvent = {
  type: string;
  data: any;
  timestamp: number;
};