import { useEffect, useState } from "react";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";
import { Sidebar } from "./Sidebar";
import { ThreadPanel } from "./ThreadPanel";
import { listConversations } from "../lib/actions/slack.actions";
import type { Conversation, Message, SentMessage } from "../types";

export function Workspace() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [sentMessage, setSentMessage] = useState<SentMessage | null>(null);
  const [thread, setThread] = useState<Message | null>(null);
  const [workspaceName, setWorkspaceName] = useState("Slate");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listConversations()
      .then((result) => {
        setConversations(result.conversations);
        setWorkspaceName(result.workspace_name || "Slate");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => setLoading(false));
  }, []);

  const activeName = active?.display_name || active?.name || "Select a conversation";
  const handleSelectConversation = (conversation: Conversation) => {
    setActive(conversation);
    setThread(null);
  };

  return (
    <main className="h-screen min-h-[480px] bg-[#1b1b1b] p-3 text-[#ededed]">
      <div className="grid h-full grid-cols-[40px_314px_minmax(0,1fr)] gap-1.5 rounded-[24px] bg-[#202020] p-3">
        <div className="flex flex-col items-center gap-3 rounded-lg bg-[#1c1c1c] py-2">
          <div className="flex size-8 items-center justify-center rounded-md bg-[#292929] text-lg font-semibold text-[#d9e36b]">
            S
          </div>
          <div className="h-px w-6 bg-[#383838]" />
        </div>

        <Sidebar
          conversations={conversations}
          activeId={active?.id ?? null}
          workspaceName={workspaceName}
          loading={loading}
          error={error}
          onSelect={handleSelectConversation}
        />

        <section className="flex min-w-0 flex-col overflow-hidden rounded-lg bg-[#1e1e1e]">
          <header className="flex h-[58px] shrink-0 flex-col justify-center border-b border-[#555] px-4">
            <h1 className="truncate text-[20px] leading-6">{activeName}</h1>
            <p className="truncate text-[10px] leading-4 text-[#a2a2a2]">
              {active ? (active.is_private ? "Private channel" : "Conversation") : " "}
            </p>
          </header>
          <div className="flex min-h-0 flex-1">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <MessageList
                channelId={active?.id ?? null}
                sentMessage={sentMessage}
                onOpenThread={setThread}
              />
              <Composer
                channelId={active?.id ?? null}
                onMessageSent={(channel, message: Message) =>
                  setSentMessage({ channel, message })
                }
              />
            </div>
            {active && thread && (
              <ThreadPanel
                key={`${active.id}:${thread.ts}`}
                channelId={active.id}
                rootMessage={thread}
                onClose={() => setThread(null)}
              />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
