import { TradingSession } from "@/types/terminal";

export interface SessionStatus {
  id: TradingSession;
  name: string;
  city: string;
  isOpen: boolean;
  hoursUtc: string;
}

/**
 * Computes active global commodity/FX trading sessions based on current UTC hour.
 * Asia (Tokyo/Sydney): 00:00 - 09:00 UTC
 * Europe (London): 07:00 - 16:00 UTC
 * US (New York): 12:00 - 21:00 UTC
 */
export function getActiveMarketSessions(date: Date): {
  sessions: SessionStatus[];
  isWeekend: boolean;
} {
  const utcDay = date.getUTCDay(); // 0=Sun, 6=Sat
  const utcHour = date.getUTCHours();

  // Commodity spot markets close Friday 22:00 UTC -> Sunday 22:00 UTC
  const isWeekend =
    utcDay === 6 ||
    (utcDay === 5 && utcHour >= 22) ||
    (utcDay === 0 && utcHour < 22);

  const sessions: SessionStatus[] = [
    {
      id: "Á",
      name: "Phiên Á",
      city: "Tokyo",
      isOpen: !isWeekend && utcHour >= 0 && utcHour < 9,
      hoursUtc: "00:00–09:00 UTC",
    },
    {
      id: "Âu",
      name: "Phiên Âu",
      city: "London",
      isOpen: !isWeekend && utcHour >= 7 && utcHour < 16,
      hoursUtc: "07:00–16:00 UTC",
    },
    {
      id: "Mỹ",
      name: "Phiên Mỹ",
      city: "New York",
      isOpen: !isWeekend && utcHour >= 12 && utcHour < 21,
      hoursUtc: "12:00–21:00 UTC",
    },
  ];

  return { sessions, isWeekend };
}

export function formatTimeInTimezone(date: Date, ianaTimezone: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: ianaTimezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 19);
  }
}

export function formatDateTimeInTimezone(
  isoString: string,
  ianaTimezone: string
): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: ianaTimezone,
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
