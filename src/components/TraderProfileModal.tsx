"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  CandleThemePreset,
  DEFAULT_SYMBOLS,
  DEFAULT_TRADER_PROFILE,
  EXTRA_SUGGESTED_SYMBOLS,
  LayoutMode,
  SymbolDefinition,
  TIMEZONE_OPTIONS,
  TraderProfile,
  TradingSession,
  TradingStyle,
} from "@/types/terminal";

interface TraderProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TraderProfile;
  onSave: (next: TraderProfile) => void;
}

const STYLES: { value: TradingStyle; label: string; desc: string }[] = [
  { value: "Scalping", label: "Scalping", desc: "Lướt sóng nhanh M5–M15, SL chặt" },
  { value: "Intraday", label: "Intraday", desc: "Giao dịch trong ngày M15–H1" },
  { value: "Swing", label: "Swing", desc: "Giữ lệnh nhiều ngày theo H4–D1" },
];

const SESSIONS: { value: TradingSession; label: string; hours: string }[] = [
  { value: "Á", label: "Phiên Á", hours: "07:00–16:00 (GMT+7)" },
  { value: "Âu", label: "Phiên Âu", hours: "14:00–23:00 (GMT+7)" },
  { value: "Mỹ", label: "Phiên Mỹ", hours: "19:00–04:00 (GMT+7)" },
];

const CANDLE_THEMES: {
  value: CandleThemePreset;
  label: string;
  up: string;
  down: string;
}[] = [
  { value: "classic", label: "Xanh Ngọc / Đỏ", up: "#10B981", down: "#EF4444" },
  { value: "cyan-amber", label: "Xanh Biển / Cam", up: "#0284C7", down: "#F59E0B" },
  { value: "gold-slate", label: "Vàng Gold / Xám", up: "#D97706", down: "#475569" },
];

const QUICK_RULES = [
  "Không đánh trước tin CPI / FOMC / NFP 30 phút",
  "Chỉ canh Buy/Sell thuận xu hướng H4",
  "Dời SL về hòa vốn (BE) sau khi chạm TP1",
  "Tối đa 2 lệnh thua/ngày thì dừng giao dịch",
];

export function TraderProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
}: TraderProfileModalProps) {
  const [draft, setDraft] = useState<TraderProfile>(profile);
  const [customTvCode, setCustomTvCode] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [activeTab, setActiveTab] = useState<"general" | "risk" | "watchlist">(
    "general"
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const allAvailableSymbols: SymbolDefinition[] = [
    ...DEFAULT_SYMBOLS,
    ...EXTRA_SUGGESTED_SYMBOLS,
    ...draft.customSymbols,
  ];

  const maxRiskUsd = (draft.capitalUsd * draft.maxRiskPercent) / 100;
  const minTargetUsd = maxRiskUsd * draft.minRR;

  const toggleSession = (session: TradingSession) => {
    setDraft((prev) => {
      const exists = prev.preferredSessions.includes(session);
      if (exists && prev.preferredSessions.length === 1) return prev;
      return {
        ...prev,
        preferredSessions: exists
          ? prev.preferredSessions.filter((s) => s !== session)
          : [...prev.preferredSessions, session],
      };
    });
  };

  const toggleWatchlist = (tvSymbol: string) => {
    setDraft((prev) => {
      const exists = prev.watchlist.includes(tvSymbol);
      if (exists && prev.watchlist.length === 1) return prev;
      return {
        ...prev,
        watchlist: exists
          ? prev.watchlist.filter((s) => s !== tvSymbol)
          : [...prev.watchlist, tvSymbol],
      };
    });
  };

  const handleAddCustomSymbol = () => {
    const cleaned = customTvCode.trim().toUpperCase();
    if (!cleaned || !cleaned.includes(":")) return;
    if (allAvailableSymbols.some((s) => s.tvSymbol === cleaned)) {
      if (!draft.watchlist.includes(cleaned)) {
        setDraft((prev) => ({
          ...prev,
          watchlist: [...prev.watchlist, cleaned],
        }));
      }
      setCustomTvCode("");
      setCustomLabel("");
      return;
    }
    const shortPart = cleaned.split(":")[1] || cleaned;
    const newSym: SymbolDefinition = {
      tvSymbol: cleaned,
      shortCode: shortPart,
      displayName: customLabel.trim() || shortPart,
      category: "Tùy chỉnh",
      unitHint: "Custom",
      tradingViewSlug: cleaned.replace(":", "-"),
    };
    setDraft((prev) => ({
      ...prev,
      customSymbols: [...prev.customSymbols, newSym],
      watchlist: [...prev.watchlist, cleaned],
    }));
    setCustomTvCode("");
    setCustomLabel("");
  };

  const handleRemoveCustomSymbol = (tvSymbol: string) => {
    setDraft((prev) => ({
      ...prev,
      customSymbols: prev.customSymbols.filter((s) => s.tvSymbol !== tvSymbol),
      watchlist: prev.watchlist.filter((s) => s !== tvSymbol),
    }));
  };

  const appendQuickRule = (rule: string) => {
    setDraft((prev) => {
      const trimmed = prev.personalRules.trim();
      if (trimmed.includes(rule)) return prev;
      return {
        ...prev,
        personalRules: trimmed ? `${trimmed}\n- ${rule}` : `- ${rule}`,
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      displayName: draft.displayName.trim() || "Trader",
      capitalUsd: Math.max(100, Number(draft.capitalUsd) || 10000),
      maxRiskPercent: Math.min(10, Math.max(0.1, Number(draft.maxRiskPercent) || 1)),
      minRR: Math.min(10, Math.max(0.5, Number(draft.minRR) || 2)),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trader-profile-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl sm:rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--navy-soft)] border border-[var(--navy-soft-border)] text-[var(--navy-soft-text)]">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="trader-profile-title"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Cá nhân hóa — Hồ sơ Trader
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Lưu tự động trên trình duyệt và đồng bộ trực tiếp vào Gemini AI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex border-b border-[var(--border-subtle)] px-4 gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: "general" as const, label: "Hồ sơ & Phong cách", icon: User },
            { id: "risk" as const, label: "Vốn & Quy tắc", icon: Shield },
            { id: "watchlist" as const, label: "Watchlist & Hiển thị", icon: Star },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--navy-primary)] text-[var(--navy-soft-text)] font-semibold"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {activeTab === "general" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="profile-display-name"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Tên hiển thị
                    </label>
                    <input
                      id="profile-display-name"
                      type="text"
                      value={draft.displayName}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          displayName: e.target.value,
                        }))
                      }
                      placeholder="VD: Minh Quân"
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-timezone"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Múi giờ giao dịch
                    </label>
                    <select
                      id="profile-timezone"
                      value={draft.timezoneIana}
                      onChange={(e) => {
                        const found = TIMEZONE_OPTIONS.find(
                          (tz) => tz.iana === e.target.value
                        );
                        if (found) {
                          setDraft((prev) => ({
                            ...prev,
                            timezoneIana: found.iana,
                            timezoneOffset: found.offset,
                          }));
                        }
                      }}
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--navy-primary)] focus:outline-none"
                    >
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz.iana} value={tz.iana}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Trading Style */}
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                    Phong cách giao dịch
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {STYLES.map((style) => {
                      const selected = draft.tradingStyle === style.value;
                      return (
                        <button
                          key={style.value}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              tradingStyle: style.value,
                            }))
                          }
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-[var(--navy-primary)] bg-[var(--navy-soft)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-semibold ${
                                selected
                                  ? "text-[var(--navy-soft-text)]"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {style.label}
                            </span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 text-[var(--navy-soft-text)]" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            {style.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Sessions */}
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                    Khung giờ / Phiên ưu tiên
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SESSIONS.map((session) => {
                      const selected = draft.preferredSessions.includes(
                        session.value
                      );
                      return (
                        <button
                          key={session.value}
                          type="button"
                          onClick={() => toggleSession(session.value)}
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-[var(--bull-border)] bg-[var(--bull-bg)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-semibold ${
                                selected
                                  ? "text-[var(--bull-text)]"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {session.label}
                            </span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 text-[var(--bull-text)]" />
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {session.hours}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === "risk" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="profile-capital"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Vốn mặc định (USD)
                    </label>
                    <input
                      id="profile-capital"
                      type="number"
                      min={100}
                      step={100}
                      value={draft.capitalUsd}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          capitalUsd: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-risk"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      % Rủi ro tối đa / lệnh
                    </label>
                    <input
                      id="profile-risk"
                      type="number"
                      min={0.1}
                      max={10}
                      step={0.1}
                      value={draft.maxRiskPercent}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          maxRiskPercent: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-min-rr"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Tỷ lệ R:R tối thiểu (1:X)
                    </label>
                    <input
                      id="profile-min-rr"
                      type="number"
                      min={0.5}
                      max={10}
                      step={0.1}
                      value={draft.minRR}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          minRR: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div>
                    <span className="text-xs text-[var(--text-muted)]">
                      Rủi ro tối đa mỗi lệnh
                    </span>
                    <p className="font-mono text-sm font-semibold text-[var(--bear-text)] tabular-nums mt-0.5">
                      ${maxRiskUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })} USD
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-muted)]">
                      Mục tiêu tối thiểu (1:{draft.minRR})
                    </span>
                    <p className="font-mono text-sm font-semibold text-[var(--bull-text)] tabular-nums mt-0.5">
                      +${minTargetUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })} USD
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-rules"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Quy tắc giao dịch cá nhân (Gemini AI sẽ kiểm tra chéo)
                  </label>
                  <textarea
                    id="profile-rules"
                    rows={5}
                    value={draft.personalRules}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        personalRules: e.target.value,
                      }))
                    }
                    placeholder="VD: Không đánh trước tin CPI/FOMC, chỉ canh Buy/Sell theo xu hướng H4..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--navy-primary)] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_RULES.map((rule) => (
                      <button
                        key={rule}
                        type="button"
                        onClick={() => appendQuickRule(rule)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--navy-soft-border)] hover:text-[var(--navy-soft-text)] transition-colors cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        {rule}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === "watchlist" && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                    Watchlist hiển thị trên thanh chuyển nhanh
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allAvailableSymbols.map((sym) => {
                      const pinned = draft.watchlist.includes(sym.tvSymbol);
                      const isCustom = sym.category === "Tùy chỉnh";
                      return (
                        <div
                          key={sym.tvSymbol}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors ${
                            pinned
                              ? "border-[var(--navy-soft-border)] bg-[var(--navy-soft)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(sym.tvSymbol)}
                            className="flex flex-1 items-center gap-2 text-left cursor-pointer"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                pinned
                                  ? "fill-[var(--navy-primary)] text-[var(--navy-primary)]"
                                  : "text-[var(--text-muted)]"
                              }`}
                            />
                            <div>
                              <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                                {sym.shortCode}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)]">
                                {sym.displayName}
                              </div>
                            </div>
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveCustomSymbol(sym.tvSymbol)
                              }
                              title="Xóa mã tùy chỉnh"
                              className="ml-2 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bear-bg)] hover:text-[var(--bear-text)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={customTvCode}
                      onChange={(e) => setCustomTvCode(e.target.value)}
                      placeholder="Thêm mã TV (VD: COMEX:GC1!)"
                      className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                      placeholder="Tên gợi nhớ (tuỳ chọn)"
                      className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSymbol}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm
                    </button>
                  </div>
                </div>

                {/* Candle Color Customization */}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Palette className="h-4 w-4 text-[var(--navy-soft-text)]" />
                      <div>
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          Tùy chỉnh màu nến biểu đồ
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Áp dụng bảng màu nến riêng lên TradingView Widget
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.customCandleColors}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          customCandleColors: !prev.customCandleColors,
                        }))
                      }
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                        draft.customCandleColors
                          ? "bg-[var(--navy-primary)]"
                          : "bg-[var(--border-strong)]"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          draft.customCandleColors
                            ? "translate-x-4.5"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {draft.customCandleColors && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {CANDLE_THEMES.map((theme) => {
                        const selected = draft.candleTheme === theme.value;
                        return (
                          <button
                            key={theme.value}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                candleTheme: theme.value,
                              }))
                            }
                            className={`rounded-md border p-2.5 text-left transition-colors cursor-pointer ${
                              selected
                                ? "border-[var(--navy-primary)] bg-[var(--navy-soft)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-1">
                              <span
                                className="h-3 w-2 rounded-xs"
                                style={{ backgroundColor: theme.up }}
                              />
                              <span
                                className="h-3 w-2 rounded-xs"
                                style={{ backgroundColor: theme.down }}
                              />
                            </div>
                            <span className="text-[11px] text-[var(--text-secondary)]">
                              {theme.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Layout Density */}
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                    Chế độ bố cục giao diện
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          value: "full" as LayoutMode,
                          title: "Đầy đủ (Mặc định)",
                          desc: "Hiển thị thanh công cụ vẽ bên trái và thanh quản trị vốn phía dưới.",
                        },
                        {
                          value: "compact" as LayoutMode,
                          title: "Gọn (Tập trung biểu đồ)",
                          desc: "Ẩn các thanh phụ để mở rộng tối đa diện tích biểu đồ giá.",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = draft.layoutMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              layoutMode: opt.value,
                            }))
                          }
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? "border-[var(--navy-primary)] bg-[var(--navy-soft)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                          }`}
                        >
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {opt.title}
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3.5">
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_TRADER_PROFILE)}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Mặc định
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Hủy
              </button>
              <button
                id="save-trader-profile-btn"
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--navy-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--navy-hover)] transition-colors cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu hồ sơ
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
