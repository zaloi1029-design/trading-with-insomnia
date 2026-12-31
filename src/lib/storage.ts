import {
  AnalysisHistoryEntry,
  DEFAULT_TRADER_PROFILE,
  IndicatorKey,
  TimeframeKey,
  TraderProfile,
} from "@/types/terminal";

const PROFILE_STORAGE_KEY = "aurum_terminal_trader_profile_v1";
const HISTORY_STORAGE_KEY = "aurum_terminal_ai_history_v1";
const CHART_PREFS_STORAGE_KEY = "aurum_terminal_chart_prefs_v1";

export interface ChartPrefs {
  activeSymbol: string;
  timeframe: TimeframeKey;
  indicators: Record<IndicatorKey, boolean>;
}

export const DEFAULT_CHART_PREFS: ChartPrefs = {
  activeSymbol: "OANDA:XAUUSD",
  timeframe: "H1",
  indicators: {
    EMA20: true,
    EMA50: true,
    RSI: true,
    MACD: false,
  },
};

export function loadTraderProfile(): TraderProfile {
  if (typeof window === "undefined") return DEFAULT_TRADER_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_TRADER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<TraderProfile>;
    return {
      ...DEFAULT_TRADER_PROFILE,
      ...parsed,
      preferredSessions:
        Array.isArray(parsed.preferredSessions) && parsed.preferredSessions.length > 0
          ? parsed.preferredSessions
          : DEFAULT_TRADER_PROFILE.preferredSessions,
      watchlist:
        Array.isArray(parsed.watchlist) && parsed.watchlist.length > 0
          ? parsed.watchlist
          : DEFAULT_TRADER_PROFILE.watchlist,
      customSymbols: Array.isArray(parsed.customSymbols) ? parsed.customSymbols : [],
    };
  } catch {
    return DEFAULT_TRADER_PROFILE;
  }
}

export function saveTraderProfile(profile: TraderProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error("Failed to save trader profile:", err);
  }
}

export function loadChartPrefs(): ChartPrefs {
  if (typeof window === "undefined") return DEFAULT_CHART_PREFS;
  try {
    const raw = window.localStorage.getItem(CHART_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_CHART_PREFS;
    const parsed = JSON.parse(raw) as Partial<ChartPrefs>;
    return {
      activeSymbol: parsed.activeSymbol || DEFAULT_CHART_PREFS.activeSymbol,
      timeframe: parsed.timeframe || DEFAULT_CHART_PREFS.timeframe,
      indicators: {
        ...DEFAULT_CHART_PREFS.indicators,
        ...(parsed.indicators || {}),
      },
    };
  } catch {
    return DEFAULT_CHART_PREFS;
  }
}

export function saveChartPrefs(prefs: ChartPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHART_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error("Failed to save chart prefs:", err);
  }
}

export type HistoryBySymbol = Record<string, AnalysisHistoryEntry[]>;

export function loadAnalysisHistory(): HistoryBySymbol {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as HistoryBySymbol;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

export function saveAnalysisHistory(history: HistoryBySymbol): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // If localStorage quota is exceeded due to thumbnails, strip imagePreview and retry
    try {
      const stripped: HistoryBySymbol = {};
      for (const [sym, entries] of Object.entries(history)) {
        stripped[sym] = entries.slice(0, 15).map((e) => ({
          ...e,
          imagePreview: undefined,
        }));
      }
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(stripped));
    } catch (err) {
      console.error("Failed to persist analysis history:", err);
    }
  }
}

export function addHistoryEntry(
  current: HistoryBySymbol,
  entry: AnalysisHistoryEntry
): HistoryBySymbol {
  const existing = current[entry.symbol] || [];
  const nextForSymbol = [entry, ...existing].slice(0, 20);
  const next = {
    ...current,
    [entry.symbol]: nextForSymbol,
  };
  saveAnalysisHistory(next);
  return next;
}

export function deleteHistoryEntry(
  current: HistoryBySymbol,
  symbol: string,
  entryId: string
): HistoryBySymbol {
  const existing = current[symbol] || [];
  const next = {
    ...current,
    [symbol]: existing.filter((item) => item.id !== entryId),
  };
  saveAnalysisHistory(next);
  return next;
}

export function clearSymbolHistory(
  current: HistoryBySymbol,
  symbol: string
): HistoryBySymbol {
  const next = { ...current };
  delete next[symbol];
  saveAnalysisHistory(next);
  return next;
}
