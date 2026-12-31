"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { LineChart, Sparkles, UserCheck } from "lucide-react";
import {
  AnalysisHistoryEntry,
  DEFAULT_SYMBOLS,
  DEFAULT_TRADER_PROFILE,
  EXTRA_SUGGESTED_SYMBOLS,
  IndicatorKey,
  SymbolDefinition,
  TimeframeKey,
  TraderProfile,
} from "@/types/terminal";
import {
  ChartPrefs,
  DEFAULT_CHART_PREFS,
  HistoryBySymbol,
  addHistoryEntry,
  clearSymbolHistory,
  deleteHistoryEntry,
  loadAnalysisHistory,
  loadChartPrefs,
  loadTraderProfile,
  saveChartPrefs,
  saveTraderProfile,
} from "@/lib/storage";
import { TerminalHeader } from "./TerminalHeader";
import { ChartToolbar } from "./ChartToolbar";
import { TradingViewChart } from "./TradingViewChart";
import { RiskStrip } from "./RiskStrip";
import { TraderProfileModal } from "./TraderProfileModal";
import { AICopilotPanel } from "./AICopilotPanel";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function CommodityTerminalClient() {
  const [profile, setProfile] = useState<TraderProfile>(() =>
    loadTraderProfile()
  );
  const [chartPrefs, setChartPrefs] = useState<ChartPrefs>(() =>
    loadChartPrefs()
  );
  const [historyBySymbol, setHistoryBySymbol] = useState<HistoryBySymbol>(() =>
    loadAnalysisHistory()
  );
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<"chart" | "ai">("chart");

  const theme = profile.theme || "light";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const allSymbols: SymbolDefinition[] = useMemo(() => {
    const map = new Map<string, SymbolDefinition>();
    for (const s of [
      ...DEFAULT_SYMBOLS,
      ...EXTRA_SUGGESTED_SYMBOLS,
      ...profile.customSymbols,
    ]) {
      map.set(s.tvSymbol, s);
    }
    return Array.from(map.values());
  }, [profile.customSymbols]);

  const activeSymbolObj: SymbolDefinition = useMemo(() => {
    return (
      allSymbols.find((s) => s.tvSymbol === chartPrefs.activeSymbol) ||
      DEFAULT_SYMBOLS[0]
    );
  }, [allSymbols, chartPrefs.activeSymbol]);

  const handleSaveProfile = (next: TraderProfile) => {
    setProfile(next);
    saveTraderProfile(next);
    if (
      !next.watchlist.includes(chartPrefs.activeSymbol) &&
      next.watchlist.length > 0
    ) {
      const updatedPrefs = { ...chartPrefs, activeSymbol: next.watchlist[0] };
      setChartPrefs(updatedPrefs);
      saveChartPrefs(updatedPrefs);
    }
  };

  const handleSelectSymbol = (tvSymbol: string) => {
    const next = { ...chartPrefs, activeSymbol: tvSymbol };
    setChartPrefs(next);
    saveChartPrefs(next);
  };

  const handleChangeTimeframe = (timeframe: TimeframeKey) => {
    const next = { ...chartPrefs, timeframe };
    setChartPrefs(next);
    saveChartPrefs(next);
  };

  const handleToggleIndicator = (key: IndicatorKey) => {
    const next: ChartPrefs = {
      ...chartPrefs,
      indicators: {
        ...chartPrefs.indicators,
        [key]: !chartPrefs.indicators[key],
      },
    };
    setChartPrefs(next);
    saveChartPrefs(next);
  };

  const handleToggleLayoutMode = () => {
    const next: TraderProfile = {
      ...profile,
      layoutMode: profile.layoutMode === "full" ? "compact" : "full",
    };
    setProfile(next);
    saveTraderProfile(next);
  };

  const handleToggleTheme = () => {
    const next: TraderProfile = {
      ...profile,
      theme: theme === "light" ? "dark" : "light",
    };
    setProfile(next);
    saveTraderProfile(next);
  };

  const handleToggleCandleColors = () => {
    const next: TraderProfile = {
      ...profile,
      customCandleColors: !profile.customCandleColors,
    };
    setProfile(next);
    saveTraderProfile(next);
  };

  const handleSaveHistory = (entry: AnalysisHistoryEntry) => {
    setHistoryBySymbol((prev) => addHistoryEntry(prev, entry));
  };

  const handleDeleteHistoryItem = (symbol: string, id: string) => {
    setHistoryBySymbol((prev) => deleteHistoryEntry(prev, symbol, id));
  };

  const handleClearSymbolHistory = (symbol: string) => {
    setHistoryBySymbol((prev) => clearSymbolHistory(prev, symbol));
  };

  return (
    <div
      data-theme={theme}
      className="flex h-[100dvh] flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden"
    >
      <TerminalHeader
        symbols={allSymbols}
        activeSymbol={activeSymbolObj.tvSymbol}
        onSelectSymbol={handleSelectSymbol}
        profile={profile}
        onOpenProfile={() => setIsProfileOpen(true)}
        onToggleLayoutMode={handleToggleLayoutMode}
        onToggleTheme={handleToggleTheme}
        isCopilotOpen={isCopilotOpen}
        onToggleCopilot={() => setIsCopilotOpen((prev) => !prev)}
      />

      {/* Main Split on Desktop; Tab-Switched Full Height on Mobile */}
      <main className="flex flex-1 flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Chart Section */}
        <section
          className={`${
            mobileTab === "chart" ? "flex" : "hidden lg:flex"
          } flex-1 flex-col min-w-0 min-h-0`}
        >
          <ChartToolbar
            symbolObj={activeSymbolObj}
            timeframe={chartPrefs.timeframe}
            onChangeTimeframe={handleChangeTimeframe}
            indicators={chartPrefs.indicators}
            onToggleIndicator={handleToggleIndicator}
            customCandleColors={profile.customCandleColors}
            onToggleCandleColors={handleToggleCandleColors}
          />

          <div className="flex-1 min-h-0 relative">
            <TradingViewChart
              symbol={activeSymbolObj.tvSymbol}
              timeframe={chartPrefs.timeframe}
              indicators={chartPrefs.indicators}
              timezoneIana={profile.timezoneIana}
              customCandleColors={profile.customCandleColors}
              candleTheme={profile.candleTheme}
              layoutMode={profile.layoutMode}
              theme={theme}
            />
          </div>

          {profile.layoutMode === "full" && (
            <RiskStrip
              profile={profile}
              onOpenProfile={() => setIsProfileOpen(true)}
            />
          )}
        </section>

        {/* Gemini AI Panel */}
        <div
          className={`${
            mobileTab === "ai"
              ? "flex flex-1 min-h-0"
              : isCopilotOpen
                ? "hidden lg:flex"
                : "hidden"
          } lg:flex-none lg:w-[430px] xl:w-[470px] lg:h-full shrink-0`}
        >
          <AICopilotPanel
            key={activeSymbolObj.tvSymbol}
            symbolObj={activeSymbolObj}
            timeframe={chartPrefs.timeframe}
            indicators={chartPrefs.indicators}
            profile={profile}
            onUpdateProfile={handleSaveProfile}
            onOpenProfile={() => setIsProfileOpen(true)}
            historyBySymbol={historyBySymbol}
            onSaveHistory={handleSaveHistory}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onClearSymbolHistory={handleClearSymbolHistory}
          />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Điều hướng điện thoại"
        className="flex lg:hidden items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 shrink-0"
      >
        <button
          id="mobile-nav-chart"
          type="button"
          onClick={() => setMobileTab("chart")}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobileTab === "chart"
              ? "bg-[var(--navy-soft)] text-[var(--navy-soft-text)] font-semibold"
              : "text-[var(--text-muted)]"
          }`}
        >
          <LineChart className="h-4 w-4" />
          <span>Biểu đồ</span>
        </button>

        <button
          id="mobile-nav-ai"
          type="button"
          onClick={() => setMobileTab("ai")}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobileTab === "ai"
              ? "bg-[var(--navy-soft)] text-[var(--navy-soft-text)] font-semibold"
              : "text-[var(--text-muted)]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Gemini AI</span>
        </button>

        <button
          id="mobile-nav-profile"
          type="button"
          onClick={() => setIsProfileOpen(true)}
          className="flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <UserCheck className="h-4 w-4" />
          <span>Hồ sơ</span>
        </button>
      </nav>

      {isProfileOpen && (
        <TraderProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          profile={profile}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}

export function CommodityTerminal() {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div
        data-theme="light"
        className="flex h-[100dvh] flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      >
        <div className="h-12 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[var(--navy-primary)] flex items-center justify-center font-mono text-[11px] font-bold text-white">
              TWI
            </div>
            <span className="text-xs font-bold tracking-wide">
              TRADING WITH INSOMNIA
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {DEFAULT_CHART_PREFS.activeSymbol} • {DEFAULT_TRADER_PROFILE.timezoneOffset}
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">
          Đang mở giao diện phân tích Vàng &amp; Dầu thô...
        </div>
      </div>
    );
  }

  return <CommodityTerminalClient />;
}
