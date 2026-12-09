import { MessageSquareText } from "lucide-react";
import { Mrkdwn } from "../lib/mrkdwn";
import type { Message } from "../types";

type MessageItemProps = {
  message: Message;
  onOpenThread?: (message: Message) => void;
};

export function MessageItem({ message, onOpenThread }: MessageItemProps) {
  return (
    <article className="group flex gap-3 px-5 py-3 hover:bg-[#242424]">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#343434] text-[10px] text-[#c8c8c8]">
        {message.user_name.slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <header className="mb-1 flex items-baseline gap-2">
          <span className="text-xs font-medium text-[#ededed]">
            {message.user_name}
          </span>
          <time className="text-[10px] text-[#858585]">
            {formatTime(message.ts)}
          </time>
        </header>
        <p className="whitespace-pre-wrap break-words text-xs leading-5 text-[#c8c8c8]">
          <Mrkdwn text={message.text} mentions={message.mentions} />
        </p>
        {onOpenThread && (
          <button
            type="button"
            onClick={() => onOpenThread(message)}
            className={`mt-2 inline-flex items-center gap-1 text-[10px] text-[#aeb85d] hover:text-[#e3eaa1] ${
              message.reply_count === 0 ? "opacity-0 group-hover:opacity-100" : ""
            }`}
          >
            <MessageSquareText size={12} />
            {message.reply_count > 0
              ? `${message.reply_count} replies`
              : "Reply"}
          </button>
        )}
      </div>
    </article>
  );
}

function formatTime(timestamp: string) {
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
