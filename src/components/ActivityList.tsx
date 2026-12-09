import { Bell, Hash, LockKeyhole, MessageSquare, Users } from "lucide-react";
import { Mrkdwn } from "../lib/mrkdwn";
import type { ActivityFeed, Conversation } from "../types";

type ActivityListProps = {
  feed: ActivityFeed | null;
  filter: string;
  loading: boolean;
  error: string;
  onSelect: (conversation: Conversation) => void;
};

export function ActivityList({
  feed,
  filter,
  loading,
  error,
  onSelect,
}: ActivityListProps) {
  const search = filter.trim().toLowerCase();
  const mentions =
    feed?.mentions.filter((item) =>
      `${item.conversation.display_name || item.conversation.name} ${item.message.text}`
        .toLowerCase()
        .includes(search),
    ) ?? [];
  const recent =
    feed?.recent.filter((item) =>
      `${item.conversation.display_name || item.conversation.name} ${item.message.text}`
        .toLowerCase()
        .includes(search),
    ) ?? [];

  if (loading) {
    return <p className="px-2 py-3 text-xs text-[#8e8e8e]">Loading activity</p>;
  }
  if (error) {
    return <p className="px-2 py-3 text-xs text-[#d3a2a2]">{error}</p>;
  }
  if (!feed || (mentions.length === 0 && recent.length === 0)) {
    return <p className="px-2 py-3 text-xs text-[#8e8e8e]">No recent activity</p>;
  }

  return (
    <div className="flex flex-col gap-3 pt-2">
      <ActivitySection
        title="Pings & mentions"
        items={mentions}
        onSelect={onSelect}
      />
      <ActivitySection
        title="Recent activity"
        items={recent}
        onSelect={onSelect}
      />
    </div>
  );
}

type ActivitySectionProps = {
  title: string;
  items: ActivityFeed["recent"];
  onSelect: (conversation: Conversation) => void;
};

function ActivitySection({ title, items, onSelect }: ActivitySectionProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="px-2 pb-1 text-[10px] uppercase tracking-wide text-[#858585]">
        {title}
      </h2>
      <ul className="flex flex-col gap-1">
        {items.map(({ conversation, message }) => {
          const Icon = conversation.is_private
            ? LockKeyhole
            : conversation.is_im
              ? MessageSquare
              : conversation.is_mpim
                ? Users
                : Hash;

          return (
            <li key={`${conversation.id}:${message.ts}`}>
              <button
                type="button"
                onClick={() => onSelect(conversation)}
                className="w-full rounded-md px-2 py-2 text-left hover:bg-[#292929]"
              >
                <span className="flex min-w-0 items-center gap-1.5 text-[10px] text-[#c8c8c8]">
                  {title === "Pings & mentions" ? (
                    <Bell size={12} className="shrink-0 text-[#d9e36b]" />
                  ) : (
                    <Icon size={12} className="shrink-0 text-[#929292]" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {conversation.display_name || conversation.name}
                  </span>
                  <time className="shrink-0 text-[#777]">
                    {formatTime(message.ts)}
                  </time>
                </span>
                <span className="mt-1 block truncate text-[10px] text-[#858585]">
                  {message.user_name}:{" "}
                  <Mrkdwn text={message.text} mentions={message.mentions} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function formatTime(timestamp: string) {
  return new Date(Number(timestamp) * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
