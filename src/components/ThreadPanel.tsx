import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { X } from "lucide-react";
import { loadReplies } from "../lib/actions/slack.actions";
import type { LiveMessageEvent, Message } from "../types";
import { Composer } from "./Composer";
import { MessageItem } from "./MessageItem";

type ThreadPanelProps = {
  channelId: string;
  rootMessage: Message;
  onClose: () => void;
};

export function ThreadPanel({
  channelId,
  rootMessage,
  onClose,
}: ThreadPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setMessages([]);
    setError("");
    setLoading(true);

    loadReplies(channelId, rootMessage.ts)
      .then((page) => {
        if (active) {
          setMessages((current) => mergeMessages(page.messages, current));
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelId, rootMessage.ts]);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    listen<LiveMessageEvent>("slack-message", ({ payload }) => {
      if (payload.channel !== channelId) return;
      if (payload.action === "deleted") {
        if (payload.thread_ts !== rootMessage.ts) return;
        setMessages((current) =>
          current.filter((message) => message.ts !== payload.ts),
        );
        return;
      }

      const message = payload.message;
      if (message?.thread_ts !== rootMessage.ts) return;
      setMessages((current) => mergeMessages(current, [message]));
    })
      .then((stopListening) => {
        if (cancelled) {
          stopListening();
        } else {
          unlisten = stopListening;
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [channelId, rootMessage.ts]);

  const handleMessageSent = (_channel: string, message: Message) => {
    setMessages((current) => mergeMessages(current, [message]));
  };

  return (
    <aside className="flex w-[360px] max-w-[44%] shrink-0 flex-col border-l border-[#3b3b3b] bg-[#202020]">
      <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-[#454545] px-4">
        <div>
          <h2 className="text-sm font-medium">Thread</h2>
          <p className="text-[10px] text-[#858585]">Replies</p>
        </div>
        <button
          type="button"
          aria-label="Close thread"
          onClick={onClose}
          className="flex size-7 items-center justify-center rounded-md text-[#a2a2a2] hover:bg-[#333] hover:text-[#ededed]"
        >
          <X size={15} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && messages.length === 0 && (
          <p className="px-4 py-4 text-xs text-[#8e8e8e]">Loading replies</p>
        )}
        {error && <p className="px-4 py-3 text-xs text-[#d3a2a2]">{error}</p>}
        {!loading && messages.length === 0 && !error && (
          <p className="px-4 py-4 text-xs text-[#8e8e8e]">No replies yet</p>
        )}
        {messages.map((message, index) => (
          <div
            key={message.ts}
            className={index === 0 ? "border-b border-[#383838] pb-2" : ""}
          >
            <MessageItem message={message} />
          </div>
        ))}
      </div>

      <Composer
        channelId={channelId}
        threadTs={rootMessage.ts}
        onMessageSent={handleMessageSent}
      />
    </aside>
  );
}

function sortMessages(messages: Message[]) {
  return [...messages].sort((left, right) => Number(left.ts) - Number(right.ts));
}

function mergeMessages(current: Message[], incoming: Message[]) {
  const messages = new Map(current.map((message) => [message.ts, message]));
  for (const message of incoming) messages.set(message.ts, message);
  return sortMessages([...messages.values()]);
}
