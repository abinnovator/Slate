import { Hash, LockKeyhole, MessageSquare, Users } from "lucide-react";
import type { Conversation } from "../types";

type ChannelListProps = {
  conversations: Conversation[];
  activeId: string | null;
  filter: string;
  onSelect: (conversation: Conversation) => void;
};

export function ChannelList({
  conversations,
  activeId,
  filter,
  onSelect,
}: ChannelListProps) {
  const matches = (conversation: Conversation) => {
    const name = conversation.display_name || conversation.name;
    return name.toLowerCase().includes(filter.trim().toLowerCase());
  };
  const channels = conversations.filter(
    (conversation) => !conversation.is_im && !conversation.is_mpim && !conversation.is_private && matches(conversation),
  );
  const privateChannels = conversations.filter(
    (conversation) => !conversation.is_im && !conversation.is_mpim && conversation.is_private && matches(conversation),
  );
  const directMessages = conversations.filter(
    (conversation) => conversation.is_im && matches(conversation),
  );
  const groupMessages = conversations.filter(
    (conversation) => conversation.is_mpim && matches(conversation),
  );

  return (
    <div className="flex flex-col gap-3 pt-2">
      <ConversationSection
        title="Channels"
        conversations={channels}
        activeId={activeId}
        onSelect={onSelect}
      />
      <ConversationSection
        title="Private channels"
        conversations={privateChannels}
        activeId={activeId}
        onSelect={onSelect}
      />
      <ConversationSection
        title="Direct messages"
        conversations={directMessages}
        activeId={activeId}
        onSelect={onSelect}
      />
      <ConversationSection
        title="Group messages"
        conversations={groupMessages}
        activeId={activeId}
        onSelect={onSelect}
      />
    </div>
  );
}

type ConversationSectionProps = {
  title: string;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (conversation: Conversation) => void;
};

function ConversationSection({
  title,
  conversations,
  activeId,
  onSelect,
}: ConversationSectionProps) {
  if (conversations.length === 0) return null;

  return (
    <section>
      <h2 className="px-2 pb-1 text-[10px] uppercase tracking-wide text-[#858585]">
        {title}
      </h2>
      <ul className="flex flex-col gap-0.5">
        {conversations.map((conversation) => {
          const label =
            conversation.display_name ||
            conversation.name ||
            (conversation.is_mpim ? "Group DM" : "Conversation");
          const Icon = conversation.is_private
            ? LockKeyhole
            : conversation.is_im
              ? MessageSquare
              : conversation.is_mpim
                ? Users
                : Hash;

          return (
            <li key={conversation.id}>
              <button
                type="button"
                onClick={() => onSelect(conversation)}
                className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs ${
                  activeId === conversation.id
                    ? "bg-[#363636] text-[#ededed]"
                    : "text-[#b8b8b8] hover:bg-[#292929] hover:text-[#ededed]"
                }`}
              >
                <Icon size={13} strokeWidth={1.7} className="shrink-0 text-[#929292]" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {conversation.unread_count > 0 && (
                  <span
                    aria-label={`${conversation.unread_count} unread`}
                    className="size-1.5 shrink-0 rounded-full bg-[#d9e36b]"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
