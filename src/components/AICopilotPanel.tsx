"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  History,
  ImagePlus,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  AIAnalysisResult,
  AnalysisHistoryEntry,
  GEMINI_MODEL_OPTIONS,
  GeminiModelId,
  IndicatorKey,
  SymbolDefinition,
  TimeframeKey,
  TraderProfile,
} from "@/types/terminal";
import { HistoryBySymbol } from "@/lib/storage";
import { ProcessedChartImage, processChartImageFile } from "@/lib/imageUtils";
import { formatDateTimeInTimezone } from "@/lib/marketSession";
import { AIResultView, DisclaimerFooter } from "./AIResultView";

interface AICopilotPanelProps {
  symbolObj: SymbolDefinition;
  timeframe: TimeframeKey;
  indicators: Record<IndicatorKey, boolean>;
  profile: TraderProfile;
  onUpdateProfile: (next: TraderProfile) => void;
  onOpenProfile: () => void;
  historyBySymbol: HistoryBySymbol;
  onSaveHistory: (entry: AnalysisHistoryEntry) => void;
  onDeleteHistoryItem: (symbol: string, id: string) => void;
  onClearSymbolHistory: (symbol: string) => void;
}

interface ProviderStatus {
  configured: boolean;
  provider: "gemini" | "openai" | "none";
  model: string;
}

const QUICK_PROMPTS = [
  {
    label: "Quét xu hướng & điểm vào",
    text: "Đánh giá nhanh xu hướng chính hiện tại, vùng retest đẹp nhất để canh vào lệnh thuận xu hướng và điểm vô hiệu hóa.",
  },
  {
    label: "Vùng hỗ trợ / kháng cự",
    text: "Xác định các vùng kháng cự - hỗ trợ quan trọng gần nhất và khả năng phá vỡ hoặc đảo chiều tại các vùng này.",
  },
  {
    label: "Rủi ro trước tin Mỹ",
    text: "Thị trường sắp đón tin vĩ mô Mỹ (CPI/FOMC/NFP). Đánh giá rủi ro quét thanh khoản 2 đầu và kịch bản an toàn theo quy tắc cá nhân.",
  },
];

export function AICopilotPanel({
  symbolObj,
  timeframe,
  indicators,
  profile,
  onUpdateProfile,
  onOpenProfile,
  historyBySymbol,
  onSaveHistory,
  onDeleteHistoryItem,
  onClearSymbolHistory,
}: AICopilotPanelProps) {
  const [activeTab, setActiveTab] = useState<"analyze" | "history">("analyze");
  const [geminiModel, setGeminiModel] =
    useState<GeminiModelId>("gemini-3.5-flash-lite");
  const [currentPrice, setCurrentPrice] = useState("");
  const [userNotes, setUserNotes] = useState("");
  const [chartImage, setChartImage] = useState<ProcessedChartImage | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMissingKeyError, setIsMissingKeyError] = useState(false);
  const [selectedResult, setSelectedResult] = useState<AIAnalysisResult | null>(
    null
  );
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(
    null
  );
  const [historyScope, setHistoryScope] = useState<"current" | "all">("current");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/analyze")
      .then((res) => res.json())
      .then((data: ProviderStatus) => {
        if (mounted) setProviderStatus(data);
      })
      .catch(() => {
        if (mounted) {
          setProviderStatus({
            configured: false,
            provider: "none",
            model: "unconfigured",
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentSymbolHistory = historyBySymbol[symbolObj.tvSymbol] || [];
  const activeResult = selectedResult ?? currentSymbolHistory[0]?.result ?? null;

  const handleImageFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    try {
      const processed = await processChartImageFile(file);
      setChartImage(processed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không thể xử lý ảnh tải lên."
      );
    }
  }, []);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleImageFile(file);
            break;
          }
        }
      }
    },
    [handleImageFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleImageFile(file);
    },
    [handleImageFile]
  );

  const runAnalysis = async (demoMode = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    setIsMissingKeyError(false);

    const enabledIndicators = (
      Object.entries(indicators) as [IndicatorKey, boolean][]
    )
      .filter(([, enabled]) => enabled)
      .map(([key]) => key);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: symbolObj.tvSymbol,
          symbolName: symbolObj.displayName,
          timeframe,
          activeIndicators: enabledIndicators,
          currentPrice: currentPrice.trim() || undefined,
          userNotes: userNotes.trim(),
          imageBase64: chartImage?.dataUrl,
          imageMimeType: chartImage?.mimeType,
          profile,
          geminiModel,
          demoMode,
        }),
      });

      const rawText = await response.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }

      if (!response.ok) {
        if (data?.code === "MISSING_API_KEY") {
          setIsMissingKeyError(true);
        }
        if (typeof data?.error === "string" && data.error.trim()) {
          setErrorMsg(data.error);
        } else if (response.status === 504) {
          setErrorMsg(
            "Server phản hồi quá thời gian chờ (504). Hãy chọn Flash-Lite ⚡ để phân tích siêu nhanh hoặc bấm thử lại."
          );
        } else if (response.status === 413) {
          setErrorMsg(
            "Ảnh chụp biểu đồ gửi lên hơi nặng (413). Hãy cắt gọn ảnh hoặc thử lại không kèm ảnh."
          );
        } else {
          setErrorMsg(
            `Lỗi server (${response.status}). Vui lòng thử lại sau vài giây.`
          );
        }
        return;
      }

      if (!data) {
        setErrorMsg("Server trả về dữ liệu trống. Vui lòng bấm phân tích lại.");
        return;
      }

      const analysisResult = data as unknown as AIAnalysisResult;
      setSelectedResult(analysisResult);

      const newEntry: AnalysisHistoryEntry = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        symbol: symbolObj.tvSymbol,
        timeframe,
        currentPrice: currentPrice.trim() || undefined,
        userNotes: userNotes.trim(),
        hasChartImage: Boolean(chartImage),
        imagePreview: chartImage?.thumbnailUrl,
        createdAt: analysisResult.meta.analyzedAt,
        result: analysisResult,
      };
      onSaveHistory(newEntry);
    } catch {
      setErrorMsg(
        "Mất kết nối mạng tới server phân tích. Hãy kiểm tra mạng và bấm thử lại."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const allHistory: AnalysisHistoryEntry[] = Object.values(historyBySymbol)
    .flat()
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  const displayedHistory =
    historyScope === "current" ? currentSymbolHistory : allHistory;

  const maxRiskUsd = (profile.capitalUsd * profile.maxRiskPercent) / 100;

  return (
    <aside
      onPaste={handlePaste}
      aria-label="Trợ lý Gemini AI Phân tích"
      className="flex h-full w-full flex-col lg:border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      {/* Header Tabs */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
        <div className="flex items-center gap-1.5">
          <button
            id="copilot-tab-analyze"
            type="button"
            onClick={() => setActiveTab("analyze")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "analyze"
                ? "bg-[var(--navy-primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Gemini AI
          </button>
          <button
            id="copilot-tab-history"
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "history"
                ? "bg-[var(--navy-primary)] text-white font-semibold"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Lịch sử
            <span className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
              {currentSymbolHistory.length}
            </span>
          </button>
        </div>

        <div
          className="flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 font-mono text-[11px]"
          title="GEMINI_API_KEY được đọc bảo mật phía server từ .env.local"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              providerStatus?.configured ? "bg-[#10B981]" : "bg-[#F59E0B]"
            }`}
          />
          <span className="text-[var(--text-secondary)]">
            {providerStatus?.configured
              ? `${providerStatus.provider.toUpperCase()} READY`
              : "CHƯA CÓ KEY"}
          </span>
        </div>
      </div>

      {/* Synced Trader Profile Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--text-muted)]">
          <span className="font-semibold text-[var(--navy-soft-text)]">
            {profile.tradingStyle}
          </span>
          <span>•</span>
          <span>Phiên {profile.preferredSessions.join("/")}</span>
          <span>•</span>
          <span className="font-mono tabular-nums">
            Risk {profile.maxRiskPercent}% (${maxRiskUsd.toFixed(0)})
          </span>
          <span>•</span>
          <span className="font-mono tabular-nums">1:{profile.minRR}</span>
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-[var(--navy-soft-text)] hover:underline cursor-pointer"
          title="Chỉnh sửa Hồ sơ Trader"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Hồ sơ</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activeTab === "analyze" ? (
          <>
            {/* Guided Input Card */}
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                  {symbolObj.shortCode} • {timeframe}
                </span>
                <div
                  className="flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-0.5"
                  role="group"
                  aria-label="Chọn model Gemini"
                >
                  {GEMINI_MODEL_OPTIONS.map((opt) => {
                    const selected = geminiModel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        id={`gemini-model-${opt.id}`}
                        type="button"
                        title={opt.hint}
                        onClick={() => setGeminiModel(opt.id)}
                        className={`rounded px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                          selected
                            ? "bg-[var(--navy-primary)] text-white font-semibold"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inline Editable Capital & Risk Controls */}
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="inline-capital-input"
                      className="block text-[10px] font-medium text-[var(--text-muted)] mb-1"
                    >
                      Vốn đang có ($)
                    </label>
                    <input
                      id="inline-capital-input"
                      type="number"
                      min={50}
                      step={100}
                      value={profile.capitalUsd}
                      onChange={(e) => {
                        const val = Math.max(50, Number(e.target.value) || 0);
                        onUpdateProfile({ ...profile, capitalUsd: val });
                      }}
                      className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inline-risk-input"
                      className="block text-[10px] font-medium text-[var(--text-muted)] mb-1"
                    >
                      Rủi ro / lệnh (%)
                    </label>
                    <input
                      id="inline-risk-input"
                      type="number"
                      min={0.1}
                      max={10}
                      step={0.1}
                      value={profile.maxRiskPercent}
                      onChange={(e) => {
                        const val = Math.min(
                          10,
                          Math.max(0.1, Number(e.target.value) || 0.1)
                        );
                        onUpdateProfile({ ...profile, maxRiskPercent: val });
                      }}
                      className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs font-semibold text-[var(--bear-text)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inline-rr-input"
                      className="block text-[10px] font-medium text-[var(--text-muted)] mb-1"
                    >
                      R:R tối thiểu (1:X)
                    </label>
                    <input
                      id="inline-rr-input"
                      type="number"
                      min={0.5}
                      max={10}
                      step={0.1}
                      value={profile.minRR}
                      onChange={(e) => {
                        const val = Math.min(
                          10,
                          Math.max(0.5, Number(e.target.value) || 1)
                        );
                        onUpdateProfile({ ...profile, minRR: val });
                      }}
                      className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs font-semibold text-[var(--bull-text)] tabular-nums focus:border-[var(--navy-primary)] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums pt-0.5">
                  <span className="text-[var(--bear-text)]">
                    Lỗ tối đa: -${maxRiskUsd.toFixed(0)}/lệnh
                  </span>
                  <span className="text-[var(--bull-text)]">
                    Mục tiêu: +${(maxRiskUsd * profile.minRR).toFixed(0)}
                  </span>
                </div>
              </div>

              {/* 1-Click Quick Prompts */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                  <Zap className="h-3 w-3 text-[var(--navy-soft-text)]" />
                  Chọn nhanh mục tiêu phân tích:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp.label}
                      type="button"
                      onClick={() => setUserNotes(qp.text)}
                      className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--navy-soft)] hover:border-[var(--navy-soft-border)] hover:text-[var(--navy-soft-text)] transition-colors cursor-pointer"
                    >
                      {qp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price & Notes */}
              <div className="space-y-2">
                <input
                  id="ai-current-price-input"
                  type="text"
                  value={currentPrice}
                  onChange={(e) => setCurrentPrice(e.target.value)}
                  placeholder={`Giá hiện tại (VD: ${
                    symbolObj.tvSymbol.includes("XAU")
                      ? "3561.30"
                      : symbolObj.tvSymbol.includes("EURUSD")
                        ? "1.0425"
                        : symbolObj.tvSymbol.includes("GBPUSD")
                          ? "1.2540"
                          : symbolObj.tvSymbol.includes("USDJPY")
                            ? "156.80"
                            : symbolObj.tvSymbol.includes("BTC")
                              ? "94250"
                              : symbolObj.tvSymbol.includes("OIL")
                                ? "71.40"
                                : "106.25"
                  }) — tuỳ chọn`}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--navy-primary)] focus:outline-none"
                />

                <textarea
                  id="ai-notes-textarea"
                  rows={3}
                  value={userNotes}
                  onChange={(e) => setUserNotes(e.target.value)}
                  placeholder="Ghi chú thêm bối cảnh biểu đồ hoặc chọn nhanh gợi ý ở trên..."
                  className="w-full resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--navy-primary)] focus:outline-none"
                />
              </div>

              {/* Vision Image Upload / Paste Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-lg border border-dashed transition-colors ${
                  isDragging
                    ? "border-[var(--navy-primary)] bg-[var(--navy-soft)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-canvas)]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    e.target.value = "";
                  }}
                />

                {chartImage ? (
                  <div className="p-2 flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={chartImage.thumbnailUrl}
                      alt="Ảnh biểu đồ TradingView đã tải lên"
                      className="h-14 w-24 rounded border border-[var(--border-subtle)] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {chartImage.fileName}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--bull-text)]">
                        Gemini Vision sẵn sàng • {chartImage.sizeKb} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChartImage(null)}
                      title="Xóa ảnh biểu đồ"
                      className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bear-bg)] hover:text-[var(--bear-text)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    id="upload-chart-image-btn"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 px-3 py-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4 text-[var(--navy-soft-text)]" />
                    <span>Tải ảnh biểu đồ hoặc nhấn</span>
                    <kbd className="inline-flex items-center gap-1 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                      <ClipboardPaste className="h-3 w-3" />
                      Ctrl+V
                    </kbd>
                  </button>
                )}
              </div>

              {/* Primary CTA Row */}
              <div className="flex items-center gap-2">
                <button
                  id="run-ai-analysis-btn"
                  type="button"
                  disabled={isLoading}
                  onClick={() => runAnalysis(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--navy-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--navy-hover)] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gemini đang phân tích {symbolObj.shortCode}...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Phân tích ngay với Gemini AI
                    </>
                  )}
                </button>

                {providerStatus && !providerStatus.configured && (
                  <button
                    id="run-demo-analysis-btn"
                    type="button"
                    disabled={isLoading}
                    onClick={() => runAnalysis(true)}
                    title="Chạy thử kết quả mô phỏng khi chưa cấu hình GEMINI_API_KEY"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    Demo
                  </button>
                )}
              </div>

              {/* Error or Missing Key Helper */}
              {errorMsg && (
                <div className="rounded-lg border border-[var(--bear-border)] bg-[var(--bear-bg)] p-3 text-xs text-[var(--bear-text)] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{errorMsg}</p>
                  </div>
                  {isMissingKeyError && (
                    <div className="rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 font-mono text-[11px] text-[var(--text-primary)] space-y-2">
                      <p className="text-[var(--text-muted)]">
                        Thêm vào file <span className="font-semibold text-[var(--navy-soft-text)]">.env.local</span>:
                      </p>
                      <pre className="text-[var(--bull-text)] overflow-x-auto">
                        GEMINI_API_KEY=your_gemini_key_here
                      </pre>
                      <button
                        type="button"
                        onClick={() => runAnalysis(true)}
                        className="inline-flex items-center gap-1 rounded-md bg-[var(--navy-soft)] border border-[var(--navy-soft-border)] px-2.5 py-1 text-xs font-sans font-medium text-[var(--navy-soft-text)] cursor-pointer"
                      >
                        Chạy thử bản Demo ngay
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {activeResult ? (
              <AIResultView result={activeResult} profile={profile} />
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center space-y-2 shadow-2xs">
                <Sparkles className="mx-auto h-6 w-6 text-[var(--navy-soft-text)]" />
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Sẵn sàng phân tích {symbolObj.shortCode} ({timeframe})
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  Chọn nhanh một gợi ý phía trên hoặc dán ảnh biểu đồ TradingView (Ctrl+V), sau đó bấm{" "}
                  <strong className="text-[var(--navy-soft-text)]">
                    Phân tích ngay với Gemini AI
                  </strong>
                  .
                </p>
              </div>
            )}
          </>
        ) : (
          /* History Tab */
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setHistoryScope("current")}
                  className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                    historyScope === "current"
                      ? "bg-[var(--navy-primary)] text-white font-medium"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {symbolObj.shortCode} ({currentSymbolHistory.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryScope("all")}
                  className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                    historyScope === "all"
                      ? "bg-[var(--navy-primary)] text-white font-medium"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Tất cả ({allHistory.length})
                </button>
              </div>

              {currentSymbolHistory.length > 0 && historyScope === "current" && (
                <button
                  type="button"
                  onClick={() => onClearSymbolHistory(symbolObj.tvSymbol)}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[var(--bear-text)] hover:bg-[var(--bear-bg)] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa mã này
                </button>
              )}
            </div>

            {displayedHistory.length === 0 ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-xs text-[var(--text-muted)]">
                Chưa có lịch sử phân tích nào được lưu cho{" "}
                {historyScope === "current" ? symbolObj.shortCode : "các mã"}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayedHistory.map((item) => {
                  const biasColor =
                    item.result.primaryBias === "Tăng"
                      ? "text-[var(--bull-text)] bg-[var(--bull-bg)]"
                      : item.result.primaryBias === "Giảm"
                        ? "text-[var(--bear-text)] bg-[var(--bear-bg)]"
                        : "text-[var(--warn-text)] bg-[var(--warn-bg)]";

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 hover:border-[var(--navy-soft-border)] transition-colors shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedResult(item.result);
                            setActiveTab("analyze");
                          }}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                              {item.symbol}
                            </span>
                            <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                              {item.timeframe}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${biasColor}`}
                            >
                              {item.result.primaryBias}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-xs font-medium text-[var(--text-secondary)]">
                            {item.result.summaryHeadline}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
                            <span>
                              {formatDateTimeInTimezone(
                                item.createdAt,
                                profile.timezoneIana
                              )}
                            </span>
                            {item.currentPrice && (
                              <span>• Giá: {item.currentPrice}</span>
                            )}
                            {item.hasChartImage && <span>• Ảnh Vision</span>}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onDeleteHistoryItem(item.symbol, item.id)
                          }
                          title="Xóa mục này"
                          className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bear-bg)] hover:text-[var(--bear-text)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {item.imagePreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedResult(item.result);
                            setActiveTab("analyze");
                          }}
                          className="mt-2 block w-full overflow-hidden rounded border border-[var(--border-subtle)] cursor-pointer"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.imagePreview}
                            alt="Thumbnail biểu đồ đã phân tích"
                            className="h-20 w-full object-cover opacity-90 hover:opacity-100 transition-opacity"
                          />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <DisclaimerFooter />
    </aside>
  );
}
