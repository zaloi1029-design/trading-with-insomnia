"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  Maximize2,
  Minimize2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
  Sun,
  UserCheck,
} from "lucide-react";
import {
  SymbolDefinition,
  TraderProfile,
} from "@/types/terminal";
import {
  formatTimeInTimezone,
  getActiveMarketSessions,
} from "@/lib/marketSession";

interface TerminalHeaderProps {
  symbols: SymbolDefinition[];
  activeSymbol: string;
  onSelectSymbol: (tvSymbol: string) => void;
  profile: TraderProfile;
  onOpenProfile: () => void;
  onToggleLayoutMode: () => void;
  onToggleTheme: () => void;
  isCopilotOpen: boolean;
  onToggleCopilot: () => void;
}

const FRIENDLY_NAMES: Record<string, string> = {
  "OANDA:XAUUSD": "XAU/USD",
  "FX:EURUSD": "EUR/USD",
  "FX:GBPUSD": "GBP/USD",
  "FX:USDJPY": "USD/JPY",
  "BINANCE:BTCUSDT": "BTC/USD",
  "TVC:USOIL": "Dầu WTI",
  "TVC:UKOIL": "Dầu Brent",
  "TVC:DXY": "DXY",
};

export function TerminalHeader({
  symbols,
  activeSymbol,
  onSelectSymbol,
  profile,
  onOpenProfile,
  onToggleLayoutMode,
  onToggleTheme,
  isCopilotOpen,
  onToggleCopilot,
}: TerminalHeaderProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initial = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  const { sessions, isWeekend } = now
    ? getActiveMarketSessions(now)
    : { sessions: [], isWeekend: false };

  const clockText = now
    ? formatTimeInTimezone(now, profile.timezoneIana)
    : "--:--:--";

  const visibleSymbols = symbols.filter((s) =>
    profile.watchlist.includes(s.tvSymbol)
  );
  const switcherSymbols = visibleSymbols.length > 0 ? visibleSymbols : symbols;

  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        {/* Left: Brand + Desktop Symbol Switcher */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0 pr-2 sm:border-r sm:border-[var(--border-subtle)]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--navy-primary)] text-white font-mono text-[11px] font-bold tracking-tight shadow-xs">
              TWI
            </div>
            <div className="leading-tight">
              <h1 className="text-xs font-bold tracking-wide text-[var(--text-primary)] whitespace-nowrap">
                TRADING WITH INSOMNIA
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                XAU/USD • Forex • Hàng Hóa
              </p>
            </div>
          </div>

          {/* Desktop Symbol Pills */}
          <nav
            aria-label="Chọn tài sản phân tích"
            className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {switcherSymbols.map((sym) => {
              const isActive = sym.tvSymbol === activeSymbol;
              const label = FRIENDLY_NAMES[sym.tvSymbol] || sym.shortCode;
              return (
                <button
                  key={sym.tvSymbol}
                  id={`symbol-btn-${sym.tvSymbol.replace(/[^a-zA-Z0-9]/g, "-")}`}
                  type="button"
                  onClick={() => onSelectSymbol(sym.tvSymbol)}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[var(--navy-primary)] text-white shadow-xs"
                      : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                  title={`${sym.tvSymbol} — ${sym.displayName}`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Clock + Theme Toggle + TradingView + Layout + Profile + Gemini AI */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Session Clock (Desktop) */}
          <div className="hidden xl:flex items-center gap-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs">
            <Clock className="h-3.5 w-3.5 text-[var(--navy-soft-text)]" />
            <span className="font-mono text-[var(--text-primary)] tabular-nums">
              {clockText}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {profile.timezoneOffset}
            </span>
            <span className="h-3.5 w-px bg-[var(--border-strong)]" />
            {isWeekend ? (
              <span className="text-[11px] text-[var(--text-muted)]">
                Cuối tuần
              </span>
            ) : (
              <div className="flex items-center gap-1">
                {sessions.map((sess) => {
                  const isPreferred = profile.preferredSessions.includes(
                    sess.id
                  );
                  return (
                    <span
                      key={sess.id}
                      title={`${sess.name} (${sess.city}) • ${sess.hoursUtc}`}
                      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                        sess.isOpen
                          ? isPreferred
                            ? "bg-[var(--bull-bg)] text-[var(--bull-text)] border border-[var(--bull-border)]"
                            : "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                          : "text-[var(--text-muted)] opacity-60"
                      }`}
                    >
                      {sess.id}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Light / Dark Theme Toggle */}
          <button
            id="theme-toggle-btn"
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            title={
              profile.theme === "light"
                ? "Chuyển sang giao diện Tối (Navy Dark)"
                : "Chuyển sang giao diện Sáng (Nền trắng)"
            }
          >
            {profile.theme === "light" ? (
              <>
                <Moon className="h-3.5 w-3.5 text-[var(--navy-primary)]" />
                <span className="hidden sm:inline">Tối</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span className="hidden sm:inline">Sáng</span>
              </>
            )}
          </button>

          {/* Layout Toggle (Desktop) */}
          <button
            id="layout-mode-toggle"
            type="button"
            onClick={onToggleLayoutMode}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title={
              profile.layoutMode === "full"
                ? "Thu gọn thanh phụ để phóng to biểu đồ"
                : "Hiện đầy đủ các thanh công cụ"
            }
          >
            {profile.layoutMode === "full" ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Gọn</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Đầy đủ</span>
              </>
            )}
          </button>

          {/* Trader Profile Button (Desktop; on mobile it's in bottom nav) */}
          <button
            id="open-trader-profile-btn"
            type="button"
            onClick={onOpenProfile}
            className="hidden md:inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <UserCheck className="h-3.5 w-3.5 text-[var(--navy-soft-text)]" />
            <span className="max-w-[100px] truncate">{profile.displayName}</span>
          </button>

          {/* Gemini AI Drawer Toggle (Desktop) */}
          <button
            id="toggle-copilot-btn"
            type="button"
            onClick={onToggleCopilot}
            className={`hidden lg:inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              isCopilotOpen
                ? "bg-[var(--navy-soft)] border-[var(--navy-soft-border)] text-[var(--navy-soft-text)]"
                : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title={isCopilotOpen ? "Ẩn bảng Gemini AI" : "Mở bảng Gemini AI"}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Gemini AI</span>
            {isCopilotOpen ? (
              <PanelRightClose className="h-3.5 w-3.5 opacity-75" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5 opacity-75" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Horizontally Scrollable Symbol Strip */}
      <nav
        aria-label="Chọn tài sản trên điện thoại"
        className="mt-2 flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {switcherSymbols.map((sym) => {
          const isActive = sym.tvSymbol === activeSymbol;
          const label = FRIENDLY_NAMES[sym.tvSymbol] || sym.shortCode;
          return (
            <button
              key={sym.tvSymbol}
              type="button"
              onClick={() => onSelectSymbol(sym.tvSymbol)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--navy-primary)] text-white shadow-xs"
                  : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
