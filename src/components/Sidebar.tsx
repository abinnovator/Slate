import { useState } from "react";
import { ChannelList } from "./ChannelList";
import { Input } from "./ui/input";
import type { Conversation } from "../types";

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

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[#202020]">
      <header className="flex h-[58px] shrink-0 flex-col justify-center border-b border-[#555] px-3">
        <h1 className="truncate text-[20px] leading-6">{workspaceName}</h1>
        <p className="truncate text-[10px] leading-4 text-[#a2a2a2]">
          Slack workspace
        </p>
      </header>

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
        ) : (
          <ChannelList
            conversations={conversations}
            activeId={activeId}
            filter={filter}
            onSelect={onSelect}
          />
        )}
      </div>
    </aside>
  );
}
