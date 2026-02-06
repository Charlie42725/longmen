"use client";

import { useState, useMemo } from "react";

const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
] as const;

const DECK_OPTIONS = [1, 2, 3, 4];

// ── Types ──────────────────────────────────────────────
type NormalResult = {
  mode: "normal";
  R: number;
  gateWidth: number;
  win: number;
  post: number;
  lose: number;
};

type SameResult = {
  mode: "same";
  R: number;
  postCount: number;
  big: number;
  small: number;
};

type CalcResult = NormalResult | SameResult;

// ── Main Component ─────────────────────────────────────
export default function Home() {
  const [numDecks, setNumDecks] = useState(1);
  const [opened, setOpened] = useState<number[]>(() => Array(13).fill(0));
  const [history, setHistory] = useState<number[]>([]);
  const [postA, setPostA] = useState(0); // 0=unset, 1‑13
  const [postB, setPostB] = useState(0);

  const maxPerRank = 4 * numDecks;

  // ── Derived ────────────────────────────────────────
  const remaining = useMemo(
    () => opened.map((c) => maxPerRank - c),
    [opened, maxPerRank],
  );

  const totalRemaining = useMemo(
    () => remaining.reduce((a, b) => a + b, 0),
    [remaining],
  );

  const totalOpened = useMemo(
    () => opened.reduce((a, b) => a + b, 0),
    [opened],
  );

  // ── Handlers ───────────────────────────────────────
  function openCard(rankIdx: number) {
    if (opened[rankIdx] >= maxPerRank) return;
    setOpened((p) => {
      const n = [...p];
      n[rankIdx]++;
      return n;
    });
    setHistory((p) => [...p, rankIdx]);
  }

  function undo() {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setOpened((p) => {
      const n = [...p];
      n[last] = Math.max(0, n[last] - 1);
      return n;
    });
    setHistory((p) => p.slice(0, -1));
  }

  function resetAll() {
    setOpened(Array(13).fill(0));
    setHistory([]);
    setPostA(0);
    setPostB(0);
  }

  function changeDeck(n: number) {
    setNumDecks(n);
    setOpened(Array(13).fill(0));
    setHistory([]);
  }

  // ── Probability calculation ────────────────────────
  const result: CalcResult | null = useMemo(() => {
    if (postA === 0 || postB === 0 || totalRemaining === 0) return null;
    const R = totalRemaining;

    if (postA === postB) {
      const rank = postA;
      const postCount = remaining[rank - 1];
      let big = 0;
      for (let v = rank + 1; v <= 13; v++) big += remaining[v - 1];
      let small = 0;
      for (let v = 1; v < rank; v++) small += remaining[v - 1];
      return { mode: "same", R, postCount, big, small };
    }

    const lo = Math.min(postA, postB);
    const hi = Math.max(postA, postB);
    const gateWidth = hi - lo - 1;

    let win = 0;
    for (let v = lo + 1; v < hi; v++) win += remaining[v - 1];
    const post = remaining[lo - 1] + remaining[hi - 1];
    const lose = R - win - post;

    return { mode: "normal", R, gateWidth, win, post, lose };
  }, [postA, postB, remaining, totalRemaining]);

  // ── Risk warning ───────────────────────────────────
  const warning = useMemo(() => {
    if (!result || result.mode !== "normal") return null;
    const { gateWidth, win, post, R } = result;
    if (gateWidth === 0)
      return { level: "danger" as const, text: "門寬為 0，不可能中門！" };
    if (gateWidth === 1)
      return { level: "warn" as const, text: "門寬僅 1，中門機率極低" };
    if (post / R > 0.15)
      return { level: "warn" as const, text: "撞柱機率偏高，注意風險" };
    if (win / R > 0.7)
      return { level: "good" as const, text: "中門機率很高，可考慮加注" };
    return null;
  }, [result]);

  // ── Helper: rank role relative to gate ─────────────
  function getRankRole(
    rankIdx: number,
  ): "in" | "post" | "out" | "none" {
    if (postA === 0 || postB === 0) return "none";
    const val = rankIdx + 1;
    if (postA === postB) return val === postA ? "post" : "none";
    const lo = Math.min(postA, postB);
    const hi = Math.max(postA, postB);
    if (val === lo || val === hi) return "post";
    if (val > lo && val < hi) return "in";
    return "out";
  }

  // ── Render ─────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white select-none">
      <div className="mx-auto max-w-lg px-3 py-4 space-y-4">
        {/* ═══ Header ═══ */}
        <header className="flex items-center justify-between">
          <h1
            className="text-lg font-bold tracking-tight"
            style={{ color: "#fbbf24" }}
          >
            🐉 射龍門計算器
          </h1>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">副數</span>
            {DECK_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => changeDeck(n)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all active:scale-90 ${
                  numDecks === n
                    ? "bg-amber-500 text-slate-900 shadow-lg shadow-amber-500/25"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </header>

        {/* ═══ Gate Posts ═══ */}
        <section
          className="rounded-2xl p-3 border"
          style={{
            backgroundColor: "rgba(30,41,59,0.8)",
            borderColor: "rgba(51,65,85,0.5)",
          }}
        >
          <div className="flex items-end gap-3">
            {/* Post A */}
            <div className="flex-1">
              <label className="text-[11px] text-slate-400 mb-1 block">
                門柱 1
              </label>
              <div className="relative">
                <select
                  value={postA}
                  onChange={(e) => setPostA(Number(e.target.value))}
                  className="appearance-none w-full rounded-xl px-3 py-2.5 pr-8 text-base font-bold text-center cursor-pointer focus:outline-none transition-all"
                  style={{
                    backgroundColor: "#334155",
                    borderWidth: 1,
                    borderColor: postA ? "#f59e0b" : "#475569",
                    color: postA ? "#fbbf24" : "#94a3b8",
                  }}
                >
                  <option value={0}>選擇</option>
                  {RANKS.map((r, i) => (
                    <option key={i} value={i + 1}>
                      {r}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]">
                  ▼
                </span>
              </div>
            </div>

            {/* Divider */}
            <div className="pb-2 text-xl text-slate-600 font-bold">⚡</div>

            {/* Post B */}
            <div className="flex-1">
              <label className="text-[11px] text-slate-400 mb-1 block">
                門柱 2
              </label>
              <div className="relative">
                <select
                  value={postB}
                  onChange={(e) => setPostB(Number(e.target.value))}
                  className="appearance-none w-full rounded-xl px-3 py-2.5 pr-8 text-base font-bold text-center cursor-pointer focus:outline-none transition-all"
                  style={{
                    backgroundColor: "#334155",
                    borderWidth: 1,
                    borderColor: postB ? "#f59e0b" : "#475569",
                    color: postB ? "#fbbf24" : "#94a3b8",
                  }}
                >
                  <option value={0}>選擇</option>
                  {RANKS.map((r, i) => (
                    <option key={i} value={i + 1}>
                      {r}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]">
                  ▼
                </span>
              </div>
            </div>
          </div>

          {/* Gate Width */}
          {result && result.mode === "normal" && (
            <div className="mt-2.5 text-center">
              <span className="text-xs text-slate-500">門寬 </span>
              <span
                className={`text-sm font-bold ${
                  result.gateWidth >= 5
                    ? "text-emerald-400"
                    : result.gateWidth >= 3
                      ? "text-amber-400"
                      : "text-rose-400"
                }`}
              >
                {result.gateWidth}
              </span>
            </div>
          )}

          {/* Same-post hint */}
          {postA > 0 && postB > 0 && postA === postB && (
            <div
              className="mt-2.5 text-center text-xs font-medium"
              style={{ color: "#fbbf24" }}
            >
              同點數 — 猜大小模式
            </div>
          )}
        </section>

        {/* ═══ Results ═══ */}
        <section
          className="rounded-2xl p-4 border"
          style={{
            backgroundColor: "rgba(30,41,59,0.8)",
            borderColor: "rgba(51,65,85,0.5)",
          }}
        >
          {postA > 0 && postB > 0 && totalRemaining === 0 ? (
            <div className="text-center py-6 text-slate-500">
              <p className="text-sm">所有牌已開出</p>
            </div>
          ) : !result ? (
            <div className="text-center py-6 text-slate-500">
              <div className="text-3xl mb-1">🐉</div>
              <p className="text-sm">選擇兩個門柱開始計算</p>
            </div>
          ) : result.mode === "normal" ? (
            <div className="space-y-3.5">
              <ProbBar
                label="中門"
                emoji="✅"
                pct={result.win / result.R}
                count={result.win}
                total={result.R}
                color="emerald"
              />
              <ProbBar
                label="撞柱"
                emoji="🎯"
                pct={result.post / result.R}
                count={result.post}
                total={result.R}
                color="amber"
              />
              <ProbBar
                label="沒中"
                emoji="❌"
                pct={result.lose / result.R}
                count={result.lose}
                total={result.R}
                color="rose"
              />
            </div>
          ) : (
            <div className="space-y-3.5">
              <ProbBar
                label="猜大"
                emoji="⬆️"
                pct={result.big / result.R}
                count={result.big}
                total={result.R}
                color="emerald"
              />
              <ProbBar
                label="撞柱"
                emoji="🎯"
                pct={result.postCount / result.R}
                count={result.postCount}
                total={result.R}
                color="amber"
              />
              <ProbBar
                label="猜小"
                emoji="⬇️"
                pct={result.small / result.R}
                count={result.small}
                total={result.R}
                color="sky"
              />
            </div>
          )}
        </section>

        {/* ═══ Warning ═══ */}
        {warning && (
          <div
            className={`rounded-xl px-3 py-2.5 text-xs font-medium border ${
              warning.level === "danger"
                ? "bg-rose-500/15 text-rose-300 border-rose-500/25"
                : warning.level === "warn"
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/25"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/25"
            }`}
          >
            ⚠️ {warning.text}
          </div>
        )}

        {/* ═══ Card Tracker ═══ */}
        <section
          className="rounded-2xl p-3 border"
          style={{
            backgroundColor: "rgba(30,41,59,0.8)",
            borderColor: "rgba(51,65,85,0.5)",
          }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-semibold text-slate-400">
              已開記牌（點擊 +1）
            </h2>
            <span className="text-[10px] text-slate-600">
              已開 {totalOpened} ∕ 剩 {totalRemaining}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {RANKS.map((rank, i) => {
              const isMaxed = opened[i] >= maxPerRank;
              const role = getRankRole(i);
              const fillPct = (opened[i] / maxPerRank) * 100;

              return (
                <button
                  key={i}
                  onClick={() => openCard(i)}
                  disabled={isMaxed}
                  className={`relative flex flex-col items-center justify-center rounded-xl pt-2 pb-2.5 overflow-hidden transition-all active:scale-90 ${
                    isMaxed ? "opacity-30 cursor-not-allowed" : "cursor-pointer"
                  }`}
                  style={{
                    backgroundColor:
                      role === "in"
                        ? "rgba(16,185,129,0.15)"
                        : role === "post"
                          ? "rgba(245,158,11,0.2)"
                          : "#1e293b",
                    borderWidth: 1,
                    borderColor:
                      role === "in"
                        ? "rgba(16,185,129,0.3)"
                        : role === "post"
                          ? "rgba(245,158,11,0.4)"
                          : "rgba(51,65,85,0.5)",
                  }}
                >
                  <span className="text-sm font-bold leading-none">
                    {rank}
                  </span>
                  <span className="text-[9px] mt-0.5 text-slate-500">
                    {opened[i]}/{maxPerRank}
                  </span>

                  {/* Bottom fill indicator */}
                  <div
                    className="absolute bottom-0 left-0 right-0 h-[3px]"
                    style={{ backgroundColor: "rgba(71,85,105,0.3)" }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${fillPct}%`,
                        backgroundColor:
                          role === "in"
                            ? "#10b981"
                            : role === "post"
                              ? "#f59e0b"
                              : "#64748b",
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ═══ Actions ═══ */}
        <div className="flex gap-2.5">
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-95 border"
            style={{
              backgroundColor: history.length ? "#334155" : "#1e293b",
              borderColor: history.length ? "#475569" : "#1e293b",
              color: history.length ? "#e2e8f0" : "#334155",
            }}
          >
            ↩ 撤銷
            {history.length > 0 && ` (${RANKS[history[history.length - 1]]})`}
          </button>
          <button
            onClick={resetAll}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-95"
            style={{
              backgroundColor: "rgba(244,63,94,0.15)",
              color: "#fb7185",
              borderWidth: 1,
              borderColor: "rgba(244,63,94,0.25)",
            }}
          >
            ⟳ 重置
          </button>
        </div>

        {/* ═══ Remaining Cards (collapsible) ═══ */}
        <details className="group">
          <summary className="cursor-pointer text-xs text-slate-500 flex items-center gap-1 select-none">
            <span className="group-open:rotate-90 transition-transform text-[10px]">
              ▶
            </span>
            剩餘牌一覽
          </summary>
          <div
            className="mt-2 rounded-xl p-3 border"
            style={{
              backgroundColor: "rgba(30,41,59,0.5)",
              borderColor: "rgba(51,65,85,0.3)",
            }}
          >
            <div className="grid grid-cols-7 gap-1 text-center">
              {RANKS.map((rank, i) => (
                <div
                  key={i}
                  className={`rounded-lg py-1.5 text-[10px] ${
                    remaining[i] === 0
                      ? "text-slate-700"
                      : remaining[i] <= Math.floor(maxPerRank / 2)
                        ? "text-amber-400"
                        : "text-slate-400"
                  }`}
                >
                  <div className="font-bold text-xs">{rank}</div>
                  <div>{remaining[i]}</div>
                </div>
              ))}
            </div>
          </div>
        </details>

        {/* ═══ Footer ═══ */}
        <footer className="text-center text-[10px] text-slate-700 pb-6">
          射龍門機率計算器 v1.0
        </footer>
      </div>
    </div>
  );
}

// ── Probability Bar ────────────────────────────────────
function ProbBar({
  label,
  emoji,
  pct,
  count,
  total,
  color,
}: {
  label: string;
  emoji: string;
  pct: number;
  count: number;
  total: number;
  color: "emerald" | "amber" | "rose" | "sky";
}) {
  const display = (pct * 100).toFixed(1);
  const colors: Record<
    string,
    { bar: string; text: string; bg: string }
  > = {
    emerald: {
      bar: "#10b981",
      text: "#34d399",
      bg: "rgba(16,185,129,0.15)",
    },
    amber: {
      bar: "#f59e0b",
      text: "#fbbf24",
      bg: "rgba(245,158,11,0.15)",
    },
    rose: {
      bar: "#f43f5e",
      text: "#fb7185",
      bg: "rgba(244,63,94,0.15)",
    },
    sky: {
      bar: "#0ea5e9",
      text: "#38bdf8",
      bg: "rgba(14,165,233,0.15)",
    },
  };
  const c = colors[color];

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-xs text-slate-400">
          <span className="mr-1.5">{emoji}</span>
          {label}
        </span>
        <div className="flex items-baseline gap-1.5">
          <span
            className="text-2xl font-bold"
            style={{ color: c.text, fontVariantNumeric: "tabular-nums" }}
          >
            {display}%
          </span>
          <span className="text-[10px] text-slate-600">
            {count}/{total}
          </span>
        </div>
      </div>
      <div
        className="h-2 rounded-full overflow-hidden"
        style={{ backgroundColor: c.bg }}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct * 100}%`, backgroundColor: c.bar }}
        />
      </div>
    </div>
  );
}
