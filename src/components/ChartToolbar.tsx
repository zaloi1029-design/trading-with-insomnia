"use client";

import React from "react";
import { Activity, Palette } from "lucide-react";
import {
  IndicatorKey,
  SymbolDefinition,
  TIMEFRAME_MAP,
  TimeframeKey,
} from "@/types/terminal";

interface ChartToolbarProps {
  symbolObj: SymbolDefinition;
  timeframe: TimeframeKey;
  onChangeTimeframe: (tf: TimeframeKey) => void;
  indicators: Record<IndicatorKey, boolean>;
  onToggleIndicator: (key: IndicatorKey) => void;
  customCandleColors: boolean;
  onToggleCandleColors: () => void;
}

const TIMEFRAMES: TimeframeKey[] = [
  "M1",
  "M5",
  "M15",
  "M30",
  "H1",
  "H4",
  "D1",
  "W1",
];

const INDICATOR_ITEMS: { key: IndicatorKey; label: string; hint: string }[] = [
  { key: "EMA20", label: "EMA 20", hint: "Đường trung bình ngắn hạn" },
  { key: "EMA50", label: "EMA 50", hint: "Đường trung bình trung hạn" },
  { key: "RSI", label: "RSI", hint: "Chỉ báo sức mạnh tương đối (14)" },
  { key: "MACD", label: "MACD", hint: "Động lượng hội tụ phân kỳ" },
];

export function ChartToolbar({
  symbolObj,
  timeframe,
  onChangeTimeframe,
  indicators,
  onToggleIndicator,
  customCandleColors,
  onToggleCandleColors,
}: ChartToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
      {/* Left: Timeframes */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="hidden sm:inline font-mono text-xs font-semibold text-[var(--text-primary)]">
          {symbolObj.tvSymbol}
        </span>
        <span className="hidden sm:inline h-4 w-px bg-[var(--border-subtle)]" />

        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Khung thời gian"
        >
          <span className="mr-1 text-xs text-[var(--text-muted)] hidden md:inline">
            Khung:
          </span>
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf;
            return (
              <button
                key={tf}
                id={`tf-btn-${tf}`}
                type="button"
                onClick={() => onChangeTimeframe(tf)}
                title={`Khung ${TIMEFRAME_MAP[tf].description}`}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--navy-primary)] text-white font-semibold"
                    : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Technical Indicators + Candle Colors */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="hidden xl:inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
          <Activity className="h-3.5 w-3.5 text-[var(--navy-soft-text)]" />
          Chỉ báo:
        </span>
        {INDICATOR_ITEMS.map((ind) => {
          const enabled = indicators[ind.key];
          return (
            <button
              key={ind.key}
              id={`indicator-btn-${ind.key}`}
              type="button"
              onClick={() => onToggleIndicator(ind.key)}
              title={ind.hint}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs border transition-colors cursor-pointer ${
                enabled
                  ? "bg-[var(--bull-bg)] border-[var(--bull-border)] text-[var(--bull-text)] font-medium"
                  : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  enabled ? "bg-[#10B981]" : "bg-[var(--text-muted)]"
                }`}
              />
              {ind.label}
            </button>
          );
        })}

        <button
          id="toggle-candle-colors-btn"
          type="button"
          onClick={onToggleCandleColors}
          title="Bật/tắt màu nến tùy chỉnh từ Hồ sơ Trader"
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
            customCandleColors
              ? "bg-[var(--navy-soft)] border-[var(--navy-soft-border)] text-[var(--navy-soft-text)]"
              : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Màu nến</span>
        </button>
      </div>
    </div>
  );
}
