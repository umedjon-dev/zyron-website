import type { Channel } from "@/lib/types";

export const CHANNEL_NAME: Record<Channel, string> = { stable: "Стабильный релиз", beta: "Бета-релиз" };

export const ChannelBadge = ({ channel }: { channel: Channel }) => (
  <span className={`rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap ${channel === "stable" ? "bg-haze" : "bg-blush"}`}>
    {CHANNEL_NAME[channel]}
  </span>
);
