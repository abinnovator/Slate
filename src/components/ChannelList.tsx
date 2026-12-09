import { Hash, LockKeyhole, MessageSquare, Users } from "lucide-react";
import type { Conversation } from "../types";

type ChannelListProps = {
  conversations: Conversation[];
  activeId: string | null;
  filter: string;
  tab: "channels" | "dms";
  onSelect: (conversation: Conversation) => void;
};

export function ChannelList({
  conversations,
  activeId,
  filter,
  tab,
  onSelect,
}: ChannelListProps) {
  const search = filter.trim().toLowerCase();
  const visible = conversations.filter((conversation) =>
    (conversation.display_name || conversation.name)
      .toLowerCase()
      .includes(search),
  );
  const channels = visible.filter(
    (conversation) => !conversation.is_im && !conversation.is_mpim,
  );
  const active = channels.filter((conversation) => conversation.unread_count > 0);
  const inactive = channels.filter((conversation) => conversation.unread_count === 0);
  const dms = visible.filter(
    (conversation) => conversation.is_im || conversation.is_mpim,
  );

  if (tab === "dms") {
    return (
      <div className="pt-2">
        <ConversationSection
          title="Recent DMs"
          conversations={dms}
          activeId={activeId}
          onSelect={onSelect}
        />
        {dms.length === 0 && (
          <p className="px-2 py-3 text-xs text-[#8e8e8e]">No recent DMs</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pt-2">
      <ConversationSection
        title="Active channels"
        conversations={active}
        activeId={activeId}
        onSelect={onSelect}
      />
      {active.length === 0 && (
        <p className="px-2 text-xs text-[#8e8e8e]">No active channels</p>
      )}
      <details className="group">
        <summary className="cursor-pointer list-none px-2 py-1 text-[10px] uppercase tracking-wide text-[#858585] marker:hidden">
          Inactive channels ({inactive.length})
        </summary>
        {inactive.length > 0 ? (
          <ConversationSection
            title=""
            conversations={inactive}
            activeId={activeId}
            onSelect={onSelect}
          />
        ) : (
          <p className="px-2 py-2 text-xs text-[#8e8e8e]">No inactive channels</p>
        )}
      </details>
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
  return (
    <section>
      {title && (
        <h2 className="px-2 pb-1 text-[10px] uppercase tracking-wide text-[#858585]">
          {title}
        </h2>
      )}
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
