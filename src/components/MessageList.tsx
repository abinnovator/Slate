import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadHistory } from "../lib/actions/slack.actions";
import type { Message } from "../types";
import { MessageItem } from "./MessageItem";

type MessageListProps = {
  channelId: string | null;
};

export function MessageList({ channelId }: MessageListProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [cursor, setCursor] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollPosition = useRef<number | "bottom" | null>("bottom");

  useEffect(() => {
    let current = true;
    scrollPosition.current = "bottom";
    setMessages([]);
    setCursor("");
    setHasMore(false);
    setError("");

    if (!channelId) return () => {
      current = false;
    };

    setLoading(true);
    loadHistory(channelId)
      .then((page) => {
        if (!current) return;
        scrollPosition.current = "bottom";
        setMessages([...page.messages].reverse());
        setCursor(page.next_cursor);
        setHasMore(page.has_more);
      })
      .catch((reason: unknown) => {
        if (current) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      })
      .finally(() => {
        if (current) setLoading(false);
      });

    return () => {
      current = false;
    };
  }, [channelId]);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || scrollPosition.current === null) return;

    element.scrollTop =
      scrollPosition.current === "bottom"
        ? element.scrollHeight
        : element.scrollHeight - scrollPosition.current;
    scrollPosition.current = null;
  }, [messages]);

  const handleLoadOlder = async () => {
    if (!channelId || !cursor || loadingOlder) return;
    const element = scrollRef.current;
    scrollPosition.current = element
      ? element.scrollHeight - element.scrollTop
      : 0;
    setLoadingOlder(true);
    setError("");

    try {
      const page = await loadHistory(channelId, cursor);
      setMessages((current) => [...[...page.messages].reverse(), ...current]);
      setCursor(page.next_cursor);
      setHasMore(page.has_more);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoadingOlder(false);
    }
  };

  if (!channelId) {
    return <div className="flex-1" />;
  }

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      <div>
        {hasMore && (
          <div className="px-5 py-3">
            <button
              type="button"
              onClick={handleLoadOlder}
              disabled={loadingOlder}
              className="text-[10px] text-[#b9c15f] hover:text-[#e3eaa1] disabled:opacity-50"
            >
              {loadingOlder ? "Loading..." : "Load older"}
            </button>
          </div>
        )}
        {loading && messages.length === 0 && (
          <p className="px-5 py-4 text-xs text-[#8e8e8e]">Loading messages</p>
        )}
        {!loading && messages.length === 0 && !error && (
          <p className="px-5 py-4 text-xs text-[#8e8e8e]">No messages yet</p>
        )}
        {error && <p className="px-5 py-3 text-xs text-[#d3a2a2]">{error}</p>}
        {messages.map((message) => (
          <MessageItem key={message.ts} message={message} />
        ))}
      </div>
    </div>
  );
}
