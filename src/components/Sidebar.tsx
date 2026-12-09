import { useEffect, useState, type ReactNode } from "react";
import { Bell, Hash, MessageSquare } from "lucide-react";
import { loadActivity } from "../lib/actions/slack.actions";
import { ChannelList } from "./ChannelList";
import { ActivityList } from "./ActivityList";
import { Input } from "./ui/input";
import type { ActivityFeed, Conversation } from "../types";

type SidebarProps = {
  conversations: Conversation[];
  activeId: string | null;
  workspaceName: string;
  loading: boolean;
  error: string;
  onSelect: (conversation: Conversation) => void;
};

export function Sidebar({
  conversations,
  activeId,
  workspaceName,
  loading,
  error,
  onSelect,
}: SidebarProps) {
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<"channels" | "dms" | "activity">("channels");
  const [activity, setActivity] = useState<ActivityFeed | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityLoaded, setActivityLoaded] = useState(false);
  const [activityError, setActivityError] = useState("");

  useEffect(() => {
    if (tab !== "activity" || activityLoaded) return;
    let active = true;
    setActivityLoading(true);
    loadActivity()
      .then((feed) => {
        if (active) setActivity(feed);
      })
      .catch((reason: unknown) => {
        if (active) {
          setActivityError(
            reason instanceof Error ? reason.message : String(reason),
          );
        }
      })
      .finally(() => {
        if (active) {
          setActivityLoading(false);
          setActivityLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [tab, activityLoaded]);

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[#202020]">
      <header className="flex h-[58px] shrink-0 flex-col justify-center border-b border-[#555] px-3">
        <h1 className="truncate text-[20px] leading-6">{workspaceName}</h1>
        <p className="truncate text-[10px] leading-4 text-[#a2a2a2]">
          Slack workspace
        </p>
      </header>

      <nav className="grid grid-cols-3 gap-1 px-1.5 pt-1.5">
        <SidebarTab
          label="Channels"
          selected={tab === "channels"}
          onClick={() => setTab("channels")}
        >
          <Hash size={13} />
        </SidebarTab>
        <SidebarTab
          label="DMs"
          selected={tab === "dms"}
          onClick={() => setTab("dms")}
        >
          <MessageSquare size={13} />
        </SidebarTab>
        <SidebarTab
          label="Activity"
          selected={tab === "activity"}
          onClick={() => setTab("activity")}
        >
          <Bell size={13} />
        </SidebarTab>
      </nav>

      <div className="px-1.5 py-1">
        <Input
          aria-label="Filter conversations"
          value={filter}
          onChange={(event) => setFilter(event.currentTarget.value)}
          className="h-10 border-transparent bg-[#1c1c1c]"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
        {loading ? (
          <p className="px-2 py-3 text-xs text-[#8e8e8e]">Loading conversations</p>
        ) : error ? (
          <p className="px-2 py-3 text-xs text-[#d3a2a2]">{error}</p>
        ) : tab === "activity" ? (
          <ActivityList
            feed={activity}
            filter={filter}
            loading={activityLoading}
            error={activityError}
            onSelect={onSelect}
          />
        ) : (
          <ChannelList
            conversations={conversations}
            activeId={activeId}
            filter={filter}
            tab={tab}
            onSelect={onSelect}
          />
        )}
      </div>
    </aside>
  );
}

type SidebarTabProps = {
  label: string;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
};

function SidebarTab({ label, selected, onClick, children }: SidebarTabProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex h-8 items-center justify-center gap-1 rounded-md text-[10px] ${
        selected
          ? "bg-[#363636] text-[#ededed]"
          : "text-[#929292] hover:bg-[#292929] hover:text-[#ededed]"
      }`}
    >
      {children}
      {label}
    </button>
  );
}
