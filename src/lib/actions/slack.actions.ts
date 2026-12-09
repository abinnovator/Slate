import { invoke } from "@tauri-apps/api/core";
import type {
  AuthSession,
  AuthStatus,
  ActivityFeed,
  ConversationList,
  MessagePage,
  Message,
} from "../../types";

export function authStatus() {
  return invoke<AuthStatus>("auth_status");
}

export function signIn(userToken: string, appToken: string) {
  return invoke<AuthSession>("sign_in", {
    userToken,
    appToken,
  });
}

export function signOut() {
  return invoke<void>("sign_out");
}

export function listConversations() {
  return invoke<ConversationList>("list_conversations");
}

export function loadActivity() {
  return invoke<ActivityFeed>("load_activity");
}

export function loadHistory(channel: string, cursor?: string) {
  return invoke<MessagePage>("load_history", { channel, cursor: cursor ?? null });
}

export function loadReplies(channel: string, threadTs: string) {
  return invoke<MessagePage>("load_replies", { channel, threadTs });
}

export function sendMessage(
  channel: string,
  text: string,
  threadTs?: string,
) {
  return invoke<Message>("send_message", {
    channel,
    text,
    threadTs: threadTs ?? null,
  });
}
