"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  CandleThemePreset,
  IndicatorKey,
  LayoutMode,
  TIMEFRAME_MAP,
  ThemeMode,
  TimeframeKey,
} from "@/types/terminal";

interface TradingViewChartProps {
  symbol: string;
  timeframe: TimeframeKey;
  indicators: Record<IndicatorKey, boolean>;
  timezoneIana: string;
  customCandleColors: boolean;
  candleTheme: CandleThemePreset;
  layoutMode: LayoutMode;
  theme: ThemeMode;
}

const CANDLE_PALETTES: Record<
  CandleThemePreset,
  { up: string; down: string; wickUp: string; wickDown: string }
> = {
  classic: {
    up: "#10B981",
    down: "#EF4444",
    wickUp: "#10B981",
    wickDown: "#EF4444",
  },
  "gold-slate": {
    up: "#D97706",
    down: "#475569",
    wickUp: "#D97706",
    wickDown: "#475569",
  },
  "cyan-amber": {
    up: "#0284C7",
    down: "#F59E0B",
    wickUp: "#0284C7",
    wickDown: "#F59E0B",
  },
};

export function TradingViewChart({
  symbol,
  timeframe,
  indicators,
  timezoneIana,
  customCandleColors,
  candleTheme,
  layoutMode,
  theme,
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const studies = useMemo(() => {
    const list: Array<string | { id: string; inputs?: Record<string, number> }> = [];
    if (indicators.EMA20) {
      list.push({ id: "MAExp@tv-basicstudies", inputs: { length: 20 } });
    }
    if (indicators.EMA50) {
      list.push({ id: "MAExp@tv-basicstudies", inputs: { length: 50 } });
    }
    if (indicators.RSI) {
      list.push({ id: "RSI@tv-basicstudies", inputs: { length: 14 } });
    }
    if (indicators.MACD) {
      list.push({ id: "MACD@tv-basicstudies" });
    }
    return list;
  }, [indicators]);

  const studiesKey = JSON.stringify(studies);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    const widgetHost = document.createElement("div");
    widgetHost.className = "tradingview-widget-container__widget";
    widgetHost.style.height = "100%";
    widgetHost.style.width = "100%";
    container.appendChild(widgetHost);

    const tvInterval = TIMEFRAME_MAP[timeframe]?.tvInterval ?? "60";

    const overrides: Record<string, string | boolean> = {};
    if (customCandleColors) {
      const palette = CANDLE_PALETTES[candleTheme] || CANDLE_PALETTES.classic;
      overrides["mainSeriesProperties.candleStyle.upColor"] = palette.up;
      overrides["mainSeriesProperties.candleStyle.downColor"] = palette.down;
      overrides["mainSeriesProperties.candleStyle.borderUpColor"] = palette.up;
      overrides["mainSeriesProperties.candleStyle.borderDownColor"] = palette.down;
      overrides["mainSeriesProperties.candleStyle.wickUpColor"] = palette.wickUp;
      overrides["mainSeriesProperties.candleStyle.wickDownColor"] = palette.wickDown;
    }

    const isLight = theme === "light";

    const config: Record<string, unknown> = {
      autosize: true,
      symbol,
      interval: tvInterval,
      timezone: timezoneIana || "Asia/Ho_Chi_Minh",
      theme: isLight ? "light" : "dark",
      style: "1",
      locale: "vi_VN",
      backgroundColor: isLight ? "rgba(255, 255, 255, 1)" : "rgba(8, 17, 32, 1)",
      gridColor: isLight
        ? "rgba(15, 42, 95, 0.07)"
        : "rgba(35, 58, 94, 0.35)",
      allow_symbol_change: true,
      calendar: false,
      hide_top_toolbar: false,
      hide_side_toolbar: layoutMode === "compact",
      save_image: true,
      withdateranges: true,
      details: false,
      hotlist: false,
      studies,
      support_host: "https://www.tradingview.com",
    };

    if (Object.keys(overrides).length > 0) {
      config.overrides = overrides;
    }

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify(config);

    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [
    symbol,
    timeframe,
    studiesKey,
    studies,
    timezoneIana,
    customCandleColors,
    candleTheme,
    layoutMode,
    theme,
  ]);

  return (
    <div className="relative h-full w-full bg-[var(--bg-surface)]">
      <div
        ref={containerRef}
        id="tradingview-advanced-chart"
        className="tradingview-widget-container h-full w-full"
      />
    </div>
  );
}
