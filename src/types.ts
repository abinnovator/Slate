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
