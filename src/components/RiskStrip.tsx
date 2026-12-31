"use client";

import React from "react";
import { ShieldAlert, Target, Wallet } from "lucide-react";
import { TraderProfile } from "@/types/terminal";

interface RiskStripProps {
  profile: TraderProfile;
  onOpenProfile: () => void;
}

export function RiskStrip({ profile, onOpenProfile }: RiskStripProps) {
  const maxRiskUsd = (profile.capitalUsd * profile.maxRiskPercent) / 100;
  const minTargetUsd = maxRiskUsd * profile.minRR;

  const firstRule = profile.personalRules
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .find(Boolean);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
          <Wallet className="h-3.5 w-3.5 text-[var(--navy-soft-text)]" />
          <span>Vốn:</span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            ${profile.capitalUsd.toLocaleString("en-US")}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
          <ShieldAlert className="h-3.5 w-3.5 text-[var(--bear-text)]" />
          <span>Rủi ro ({profile.maxRiskPercent}%):</span>
          <span className="font-mono font-semibold text-[var(--bear-text)] tabular-nums">
            ${maxRiskUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
          <Target className="h-3.5 w-3.5 text-[var(--bull-text)]" />
          <span>Mục tiêu (1:{profile.minRR}):</span>
          <span className="font-mono font-semibold text-[var(--bull-text)] tabular-nums">
            +${minTargetUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-2.5 min-w-0 max-w-md">
        {firstRule && (
          <span
            className="truncate text-[var(--text-muted)]"
            title={profile.personalRules}
          >
            Quy tắc: &ldquo;{firstRule}&rdquo;
          </span>
        )}
        <button
          type="button"
          onClick={onOpenProfile}
          className="shrink-0 rounded-md bg-[var(--navy-soft)] border border-[var(--navy-soft-border)] px-2.5 py-1 text-xs font-medium text-[var(--navy-soft-text)] hover:opacity-90 transition-opacity cursor-pointer"
        >
          Sửa hồ sơ
        </button>
      </div>
    </div>
  );
}
