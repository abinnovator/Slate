export type AuthSession = {
  user_name: string;
};

export type AuthStatus = {
  signed_in: boolean;
};

export type Conversation = {
  id: string;
  name: string;
  display_name: string | null;
  is_private: boolean;
  is_im: boolean;
  is_mpim: boolean;
  unread_count: number;
};

export type ConversationList = {
  workspace_name: string;
  conversations: Conversation[];
};

export type ActivityItem = {
  conversation: Conversation;
  message: Message;
};

export type ActivityFeed = {
  mentions: ActivityItem[];
  recent: ActivityItem[];
};

export type Message = {
  ts: string;
  user_id: string | null;
  user_name: string;
  text: string;
  thread_ts: string | null;
  reply_count: number;
  mentions: Record<string, string>;
};

export type MessagePage = {
  messages: Message[];
  next_cursor: string;
  has_more: boolean;
};

export type LiveMessageEvent = {
  channel: string;
  action: "new" | "changed" | "deleted";
  ts: string;
  thread_ts: string | null;
  message: Message | null;
};

export type SentMessage = {
  channel: string;
  message: Message;
};
