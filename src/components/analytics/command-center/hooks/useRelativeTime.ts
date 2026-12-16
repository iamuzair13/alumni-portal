"use client";

import { useEffect, useState } from "react";

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, {
  numeric: "always",
  style: "narrow",
});

function formatRelative(ms: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (seconds < 60) return relativeFormatter.format(-seconds, "second");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return relativeFormatter.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  return relativeFormatter.format(-hours, "hour");
}

export function useRelativeTime(timestamp: number | undefined) {
  const [label, setLabel] = useState("—");

  useEffect(() => {
    if (!timestamp) {
      setLabel("—");
      return;
    }
    const tick = () => setLabel(formatRelative(timestamp));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timestamp]);

  return label;
}
