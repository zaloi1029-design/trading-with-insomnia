"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { AIAnalysisResult, AITradeSetup, TraderProfile } from "@/types/terminal";
import { formatDateTimeInTimezone } from "@/lib/marketSession";

interface AIResultViewProps {
  result: AIAnalysisResult;
  profile: TraderProfile;
}

export function AIResultView({ result, profile }: AIResultViewProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const maxRiskUsd = (profile.capitalUsd * profile.maxRiskPercent) / 100;

  const copySetup = (setup: AITradeSetup, idx: number) => {
    const text = `${setup.direction} (${setup.label}) | Entry: ${setup.entry} | SL: ${setup.stopLoss} | TP1: ${setup.tp1} | TP2: ${setup.tp2} | R:R ${setup.rrRatio}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    });
  };

  const biasStyle =
    result.primaryBias === "Tăng"
      ? {
          badge:
            "bg-[var(--bull-bg)] text-[var(--bull-text)] border-[var(--bull-border)]",
          Icon: TrendingUp,
        }
      : result.primaryBias === "Giảm"
        ? {
            badge:
              "bg-[var(--bear-bg)] text-[var(--bear-text)] border-[var(--bear-border)]",
            Icon: TrendingDown,
          }
        : {
            badge:
              "bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]",
            Icon: ArrowRight,
          };

  const BiasIcon = biasStyle.Icon;

  const verdictStyle =
    result.profileAlignment.verdict === "Phù hợp"
      ? "text-[var(--bull-text)] bg-[var(--bull-bg)] border-[var(--bull-border)]"
      : result.profileAlignment.verdict === "Cần thận trọng"
        ? "text-[var(--warn-text)] bg-[var(--warn-bg)] border-[var(--warn-border)]"
        : "text-[var(--bear-text)] bg-[var(--bear-bg)] border-[var(--bear-border)]";

  return (
    <div className="space-y-4 text-xs">
      {/* Model & Timestamp Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
        <span
          className={`rounded-md px-2 py-0.5 border ${
            result.meta.provider === "demo"
              ? "bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]"
              : "bg-[var(--navy-soft)] text-[var(--navy-soft-text)] border-[var(--navy-soft-border)]"
          }`}
        >
          {result.meta.provider === "demo"
            ? `DEMO • ${result.meta.model}`
            : `${result.meta.provider.toUpperCase()} • ${result.meta.model}`}
        </span>
        <span>
          {formatDateTimeInTimezone(result.meta.analyzedAt, profile.timezoneIana)}{" "}
          ({profile.timezoneOffset})
        </span>
      </div>

      {/* 1. Primary Trend & Momentum */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-3 shadow-2xs">
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="text-[13px] font-semibold leading-snug text-[var(--text-primary)]">
            {result.summaryHeadline}
          </h3>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-bold ${biasStyle.badge}`}
          >
            <BiasIcon className="h-3.5 w-3.5" />
            {result.primaryBias.toUpperCase()}
          </span>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <div>
            <span className="font-semibold text-[var(--navy-soft-text)] block mb-0.5">
              Xu hướng chính
            </span>
            <p>{result.trendAnalysis}</p>
          </div>
          <div>
            <span className="font-semibold text-[var(--navy-soft-text)] block mb-0.5">
              Động lượng hiện tại
            </span>
            <p>{result.momentumAnalysis}</p>
          </div>
        </div>

        {(result.keyLevels.resistance.length > 0 ||
          result.keyLevels.support.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2.5 border-t border-[var(--border-subtle)]">
            <div>
              <span className="block text-[11px] font-semibold text-[var(--bear-text)] mb-1.5">
                Vùng Kháng cự
              </span>
              <ul className="space-y-1">
                {result.keyLevels.resistance.map((lvl, idx) => (
                  <li
                    key={idx}
                    className="rounded-md bg-[var(--bear-bg)] border border-[var(--bear-border)] px-2.5 py-1 font-mono text-xs text-[var(--bear-text)] tabular-nums"
                  >
                    {lvl}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-[var(--bull-text)] mb-1.5">
                Vùng Hỗ trợ
              </span>
              <ul className="space-y-1">
                {result.keyLevels.support.map((lvl, idx) => (
                  <li
                    key={idx}
                    className="rounded-md bg-[var(--bull-bg)] border border-[var(--bull-border)] px-2.5 py-1 font-mono text-xs text-[var(--bull-text)] tabular-nums"
                  >
                    {lvl}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* 2. Three Scenarios */}
      <section className="space-y-2.5">
        <h4 className="text-xs font-semibold text-[var(--navy-soft-text)]">
          3 Kịch bản giá &amp; Điều kiện vô hiệu hóa
        </h4>
        <div className="space-y-2.5">
          {result.scenarios.map((sc, idx) => {
            const isBull = sc.direction === "Tăng";
            const isBear = sc.direction === "Giảm";
            const accentText = isBull
              ? "text-[var(--bull-text)]"
              : isBear
                ? "text-[var(--bear-text)]"
                : "text-[var(--warn-text)]";
            const barColor = isBull
              ? "bg-[#10B981]"
              : isBear
                ? "bg-[#EF4444]"
                : "bg-[#F59E0B]";
            const ScenarioIcon = isBull
              ? ArrowUpRight
              : isBear
                ? ArrowDownRight
                : ArrowRight;

            return (
              <div
                key={`${sc.direction}-${idx}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ScenarioIcon className={`h-4 w-4 shrink-0 ${accentText}`} />
                    <span className={`font-semibold text-xs ${accentText}`}>
                      {sc.direction}
                    </span>
                    <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                      — {sc.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-xs font-bold tabular-nums ${accentText}`}
                  >
                    {sc.probability}%
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{
                      width: `${Math.min(100, Math.max(4, sc.probability))}%`,
                    }}
                  />
                </div>

                <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  <p>
                    <span className="text-[var(--text-muted)]">Kích hoạt: </span>
                    {sc.trigger}
                  </p>
                  <p>
                    <span className="text-[var(--text-muted)]">Mục tiêu: </span>
                    <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                      {sc.targetZone}
                    </span>
                  </p>
                  <p className="rounded-md bg-[var(--bear-bg)] border border-[var(--bear-border)] px-2.5 py-1.5 text-xs text-[var(--bear-text)]">
                    <span className="font-semibold">Vô hiệu hóa: </span>
                    {sc.invalidation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Reference Trade Setup Cards */}
      {result.tradeSetups.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-[var(--navy-soft-text)]">
              Vùng đặt lệnh tham chiếu ({profile.tradingStyle})
            </h4>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              Risk: ${maxRiskUsd.toFixed(0)} • R:R ≥ 1:{profile.minRR}
            </span>
          </div>

          <div className="space-y-2">
            {result.tradeSetups.map((setup, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                        setup.direction === "BUY"
                          ? "bg-[var(--bull-bg)] text-[var(--bull-text)]"
                          : "bg-[var(--bear-bg)] text-[var(--bear-text)]"
                      }`}
                    >
                      {setup.direction}
                    </span>
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {setup.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded bg-[var(--navy-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--navy-soft-text)] tabular-nums">
                      R:R {setup.rrRatio}
                    </span>
                    <button
                      type="button"
                      onClick={() => copySetup(setup, idx)}
                      title="Sao chép thông số lệnh"
                      className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-3 w-3 text-[var(--bull-text)]" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Chép
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                    <span className="block text-[10px] text-[var(--text-muted)]">
                      Entry
                    </span>
                    <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                      {setup.entry}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                    <span className="block text-[10px] text-[var(--bear-text)]">
                      Stop Loss
                    </span>
                    <span className="font-mono font-semibold text-[var(--bear-text)] tabular-nums">
                      {setup.stopLoss}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                    <span className="block text-[10px] text-[var(--bull-text)]">
                      TP1
                    </span>
                    <span className="font-mono font-semibold text-[var(--bull-text)] tabular-nums">
                      {setup.tp1}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                    <span className="block text-[10px] text-[var(--bull-text)]">
                      TP2
                    </span>
                    <span className="font-mono font-semibold text-[var(--bull-text)] tabular-nums">
                      {setup.tp2}
                    </span>
                  </div>
                </div>

                {(setup.lotSize || setup.riskUsd || setup.rewardUsd) && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--navy-soft-border)] bg-[var(--navy-soft)] px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
                    {setup.lotSize && (
                      <span className="font-semibold text-[var(--navy-soft-text)]">
                        Khối lượng: {setup.lotSize}
                      </span>
                    )}
                    {setup.riskUsd && (
                      <span className="text-[var(--bear-text)]">
                        • Lỗ SL: {setup.riskUsd}
                      </span>
                    )}
                    {setup.rewardUsd && (
                      <span className="text-[var(--bull-text)]">
                        • Lời TP2: {setup.rewardUsd}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {setup.notes}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Profile Alignment & Rule Reminders */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--navy-soft-text)]" />
            Độ khớp Hồ sơ Trader
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${verdictStyle}`}
          >
            {result.profileAlignment.verdict}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {result.profileAlignment.notes}
        </p>

        {result.ruleReminders.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
              Nhắc nhở quy tắc cá nhân
            </span>
            <ul className="space-y-1">
              {result.ruleReminders.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-1.5 text-xs text-[var(--text-secondary)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--navy-soft-text)]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 5. Mandatory Disclaimer */}
      <div className="flex items-start gap-2 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-3 text-[11px] leading-relaxed text-[var(--warn-text)]">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <p>{result.disclaimer}</p>
      </div>
    </div>
  );
}

export function DisclaimerFooter() {
  return (
    <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-[11px] text-[var(--text-muted)]">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--navy-soft-text)]" />
      <span>
        Chỉ mang tính phân tích kỹ thuật tham khảo — không phải lời khuyên đầu tư.
      </span>
    </div>
  );
}
