"use client";

import React, { useMemo, useState } from "react";
import type { RetailerInfo } from "@/lib/pricing-engine";
import { cn, formatZar } from "@/lib/format";

export interface HistorySeriesEntry {
  retailer: RetailerInfo;
  points: {
    dateIso: string;
    priceCents: number;
    wasSpecial: boolean;
  }[];
}

export function PriceHistoryChart({
  series,
  preferredSlugs,
}: {
  series: HistorySeriesEntry[];
  preferredSlugs?: string[];
}) {
  const [hiddenSlugs, setHiddenSlugs] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const orderedSeries = useMemo(() => {
    if (!preferredSlugs || preferredSlugs.length === 0) return series;
    const prefSet = new Set(preferredSlugs);
    return [...series].sort((a, b) => {
      const aIn = prefSet.has(a.retailer.slug) ? 0 : 1;
      const bIn = prefSet.has(b.retailer.slug) ? 0 : 1;
      return aIn - bIn;
    });
  }, [series, preferredSlugs]);

  const visibleSeries = useMemo(
    () => orderedSeries.filter((s) => !hiddenSlugs.includes(s.retailer.slug)),
    [orderedSeries, hiddenSlugs]
  );

  const allDates = useMemo(() => {
    const first = orderedSeries[0];
    return first ? first.points.map((p) => p.dateIso) : [];
  }, [orderedSeries]);

  const stats = useMemo(() => {
    const active = visibleSeries.length > 0 ? visibleSeries : orderedSeries;
    let min = Number.MAX_SAFE_INTEGER;
    let max = 0;
    for (const s of active) {
      for (const p of s.points) {
        if (p.priceCents < min) min = p.priceCents;
        if (p.priceCents > max) max = p.priceCents;
      }
    }
    if (min === Number.MAX_SAFE_INTEGER) {
      min = 1000;
      max = 2000;
    }
    const pad = Math.max(200, Math.round((max - min) * 0.16));
    return {
      minRaw: min,
      maxRaw: max,
      yMin: Math.max(0, min - pad),
      yMax: max + pad,
    };
  }, [visibleSeries, orderedSeries]);

  if (orderedSeries.length === 0 || allDates.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-slate-500">
        No 90-day price history recorded yet.
      </div>
    );
  }

  const width = 680;
  const height = 240;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const getX = (idx: number) =>
    allDates.length <= 1
      ? padLeft + innerW / 2
      : padLeft + (idx / (allDates.length - 1)) * innerW;

  const getY = (cents: number) => {
    const span = Math.max(1, stats.yMax - stats.yMin);
    return padTop + innerH - ((cents - stats.yMin) / span) * innerH;
  };

  const inspectedIdx =
    activeIndex !== null ? activeIndex : allDates.length - 1;

  const toggleSlug = (slug: string) => {
    setHiddenSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  return (
    <div className="space-y-3">
      {/* Retailer Legend & Toggles */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {orderedSeries.map((s) => {
            const hidden = hiddenSlugs.includes(s.retailer.slug);
            return (
              <button
                key={s.retailer.slug}
                type="button"
                onClick={() => toggleSlug(s.retailer.slug)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer",
                  hidden
                    ? "border-slate-200 dark:border-slate-800 text-slate-400 opacity-55"
                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-2xs"
                )}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: s.retailer.brandColor }}
                />
                <span>{s.retailer.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
            90d Low: {formatZar(stats.minRaw)}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            90d High: {formatZar(stats.maxRaw)}
          </span>
        </div>
      </div>

      {/* SVG Line Chart */}
      <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="90-day multi-retailer price history chart"
        >
          {/* Horizontal Y-Axis Gridlines */}
          {[0, 0.5, 1].map((ratio) => {
            const val = Math.round(
              stats.yMin + (stats.yMax - stats.yMin) * ratio
            );
            const y = getY(val);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
                >
                  {formatZar(val)}
                </text>
              </g>
            );
          })}

          {/* Vertical inspection guide */}
          <line
            x1={getX(inspectedIdx)}
            y1={padTop}
            x2={getX(inspectedIdx)}
            y2={height - padBottom}
            stroke="currentColor"
            className="text-emerald-500/50"
            strokeWidth={1.5}
          />

          {/* Retailer Lines */}
          {visibleSeries.map((s) => {
            const polyPoints = s.points
              .map((pt, idx) => `${getX(idx)},${getY(pt.priceCents)}`)
              .join(" ");
            const inspectedPt = s.points[inspectedIdx];

            return (
              <g key={s.retailer.slug}>
                <polyline
                  fill="none"
                  stroke={s.retailer.brandColor}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polyPoints}
                />
                {s.points.map((pt, idx) =>
                  pt.wasSpecial ? (
                    <circle
                      key={pt.dateIso}
                      cx={getX(idx)}
                      cy={getY(pt.priceCents)}
                      r={3.2}
                      fill={s.retailer.brandColor}
                      stroke="#ffffff"
                      strokeWidth={1.2}
                    />
                  ) : null
                )}
                {inspectedPt && (
                  <circle
                    cx={getX(inspectedIdx)}
                    cy={getY(inspectedPt.priceCents)}
                    r={5}
                    fill={s.retailer.brandColor}
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                )}
              </g>
            );
          })}

          {/* X-Axis Date Labels & Interactive Hit Columns */}
          {allDates.map((dIso, idx) => {
            const showLabel =
              idx === 0 ||
              idx === Math.floor(allDates.length / 2) ||
              idx === allDates.length - 1;
            const colWidth = innerW / Math.max(1, allDates.length);

            return (
              <g key={dIso}>
                {showLabel && (
                  <text
                    x={getX(idx)}
                    y={height - 8}
                    textAnchor={
                      idx === 0
                        ? "start"
                        : idx === allDates.length - 1
                        ? "end"
                        : "middle"
                    }
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
                  >
                    {dIso}
                  </text>
                )}
                <rect
                  x={getX(idx) - colWidth / 2}
                  y={padTop}
                  width={colWidth}
                  height={innerH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                />
              </g>
            );
          })}
        </svg>

        {/* Inspected Week Breakdown Strip */}
        <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300">
            Week of {allDates[inspectedIdx]}:
          </span>
          <div className="flex items-center flex-wrap gap-3">
            {visibleSeries.map((s) => {
              const pt = s.points[inspectedIdx];
              if (!pt) return null;
              return (
                <span
                  key={s.retailer.slug}
                  className="inline-flex items-center gap-1 font-semibold"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.retailer.brandColor }}
                  />
                  <span className="text-slate-600 dark:text-slate-400">
                    {s.retailer.name}:
                  </span>
                  <strong className="text-slate-900 dark:text-white">
                    {formatZar(pt.priceCents)}
                  </strong>
                  {pt.wasSpecial && (
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                      (Special)
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
