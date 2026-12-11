import { useEffect, useState } from "react";

const DUSK = [18, 19.5];
const DAWN = [5, 6.5];
const TICK_MS = 60000;

// Dev builds take ?ktm=HH:MM so night can be checked during a Kathmandu day.
function devOverride() {
  if (!import.meta.env.DEV) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(window.location.search).get("ktm") || "");
  return match ? Number(match[1]) + Number(match[2]) / 60 : null;
}

export function kathmanduHour() {
  const override = devOverride();
  if (override !== null) return override;
  const [h, m] = new Date()
    .toLocaleTimeString("en-GB", { timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .split(":")
    .map(Number);
  return h + m / 60;
}

const ramp = (hour, [from, to]) => Math.min(1, Math.max(0, (hour - from) / (to - from)));

/** 0 in daylight, 1 at night, easing through dusk and dawn. */
export function darknessAt(hour) {
  return hour < 12 ? 1 - ramp(hour, DAWN) : ramp(hour, DUSK);
}

export function useKathmanduDarkness() {
  const [darkness, setDarkness] = useState(() => darknessAt(kathmanduHour()));
  useEffect(() => {
    const timer = setInterval(() => setDarkness(darknessAt(kathmanduHour())), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return darkness;
}
