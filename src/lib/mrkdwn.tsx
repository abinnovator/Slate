import { openUrl } from "@tauri-apps/plugin-opener";
import type { ReactNode } from "react";

type MrkdwnProps = {
  text: string;
  mentions: Record<string, string>;
};

const tokenPattern =
  /`([^`]+)`|<@([A-Z0-9]+)(?:\|[^>]+)?>|<#([A-Z0-9]+)(?:\|([^>]+))?>|<!(here|channel|everyone)>|<(https?:\/\/[^>|]+)(?:\|([^>]+))?>/g;

export function Mrkdwn({ text, mentions }: MrkdwnProps) {
  const decoded = decodeEntities(text);
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  tokenPattern.lastIndex = 0;
  while ((match = tokenPattern.exec(decoded)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(decoded.slice(lastIndex, match.index));
    }

    if (match[1]) {
      nodes.push(
        <code
          key={match.index}
          className="rounded bg-[#252525] px-1 py-0.5 text-[#dedede]"
        >
          {match[1]}
        </code>,
      );
    } else if (match[2]) {
      nodes.push(
        <span key={match.index} className="text-[#d9e36b]">
          @{mentions[match[2]] || match[2]}
        </span>,
      );
    } else if (match[3]) {
      nodes.push(
        <span key={match.index} className="text-[#d9e36b]">
          #{match[4] || "channel"}
        </span>,
      );
    } else if (match[5]) {
      nodes.push(
        <span key={match.index} className="text-[#d9e36b]">
          @{match[5]}
        </span>,
      );
    } else if (match[6]) {
      const url = match[6];
      nodes.push(
        <a
          key={match.index}
          href={url}
          onClick={(event) => {
            event.preventDefault();
            void openUrl(url);
          }}
          className="text-[#d0d0d0] underline decoration-[#747474] underline-offset-2 hover:text-white"
        >
          {match[7] || url}
        </a>,
      );
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < decoded.length) {
    nodes.push(decoded.slice(lastIndex));
  }

  return <>{nodes}</>;
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
