import { useState, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import { sendMessage } from "../lib/actions/slack.actions";
import type { Message } from "../types";

type ComposerProps = {
  channelId: string | null;
  threadTs?: string;
  onMessageSent: (channel: string, message: Message) => void;
};

export function Composer({
  channelId,
  threadTs,
  onMessageSent,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!channelId || !text.trim() || sending) return;
    setError("");
    setSending(true);

    try {
      const message = await sendMessage(channelId, text, threadTs);
      onMessageSent(channelId, message);
      setText("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="mx-2 mb-1.5 flex min-h-[100px] shrink-0 flex-col rounded-[20px] bg-[#333] px-3 py-2">
      {error && <p className="px-2 pb-1 text-[10px] text-[#e2a2a2]">{error}</p>}
      <div className="flex min-h-0 flex-1 items-end gap-3">
        <textarea
          aria-label="Message"
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
          disabled={!channelId || sending}
          placeholder={channelId ? "Message" : ""}
          rows={2}
          className="min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-xs leading-5 text-[#ededed] outline-none placeholder:text-[#858585] disabled:cursor-not-allowed"
        />
        <button
          type="button"
          aria-label="Send message"
          onClick={() => void handleSend()}
          disabled={!channelId || !text.trim() || sending}
          className="mb-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#d5d5d5] text-[#1b1b1b] transition-colors hover:bg-[#ededed] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowRight size={14} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
