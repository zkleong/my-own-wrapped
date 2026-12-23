import { loadFont as loadSerif } from "@remotion/google-fonts/Lora";
import { loadFont as loadSans } from "@remotion/google-fonts/SourceSans3";
import type { CSSProperties, FC, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { data, fmt, time, yearOf } from "./data";

// The look: change the colours and fonts here
export const theme = {
  background: "#FFFFFF",
  text: "#373A3C",
  muted: "#6C757D",
  accent: "#0F766E", // the ones I put on
  bar: "#C5CBD0", // everything else
  rule: "#DEE2E6",
  faint: "#F1F3F5",
};
// Letters outside these, such as Chinese or Arabic, use the fonts on your computer
const serifFont = `${loadSerif("normal", { weights: ["400"], subsets: ["latin", "latin-ext", "cyrillic", "vietnamese"] }).fontFamily}, serif`;
export const sansFont = `${loadSans("normal", { weights: ["400", "600"], subsets: ["latin", "latin-ext", "cyrillic", "vietnamese"] }).fontFamily}, sans-serif`;
export const serif = { fontFamily: serifFont } as const;
export const ellipsis = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

// t(from, to) runs 0 -> 1 between two times in seconds
export const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (from: number, to = from + 0.6) =>
    interpolate(frame, [from * fps, to * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
};

export const Page: FC<{ readonly children: ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: theme.background, color: theme.text, fontFamily: sansFont }}>{children}</AbsoluteFill>
);

export const Box: FC<{
  readonly x: number;
  readonly y: number;
  readonly w?: number;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}> = ({ x, y, w, style, children }) => <div style={{ position: "absolute", left: x, top: y, width: w, ...style }}>{children}</div>;

// A title with a smaller name after it, on one line. The name is left out when there is no room for it.
export const Names: FC<{ readonly title: string; readonly sub: string; readonly size: number; readonly subSize: number; readonly gap: number; readonly color?: string }> = ({ title, sub, size, subSize, gap, color }) => (
  <div style={{ flex: 1, minWidth: 0, height: size * 1.4, overflow: "hidden", display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: gap, lineHeight: `${size * 1.4}px` }}>
    <span style={{ ...ellipsis, maxWidth: "100%", fontSize: size, fontWeight: 600, color }}>{title}</span>
    <span style={{ ...ellipsis, flex: "1 1 80px", fontSize: subSize, color: theme.muted }}>{sub}</span>
  </div>
);

// A big title that gets smaller when it is long, and stops at the last line there is room for
export const BigTitle: FC<{ readonly children: string; readonly size: number; readonly lines: number; readonly longSize: number; readonly longLines: number }> = ({ children, size, lines, longSize, longLines }) => {
  const long = children.length > 28 || children.split(/\s+/).some((word) => word.length > 14);
  return (
    <div style={{ ...serif, fontSize: long ? longSize : size, lineHeight: 1.1, overflowWrap: "anywhere", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: long ? longLines : lines, overflow: "hidden" }}>{children}</div>
  );
};

// Skips to the left of a line, plays to the right, on one scale
export const SkipBars: FC<{ readonly left: number; readonly cx: number; readonly right: number; readonly h: number; readonly grow: number; readonly skips: number; readonly plays: number }> = ({ left, cx, right, h, grow, skips, plays }) => {
  const label = 90; // room for the number at each end
  const unit = Math.min(
    (right - label - cx) / Math.max(...data.skipPlay.map((r) => r.plays)),
    (cx - left - label) / Math.max(...data.skipPlay.map((r) => r.skips)),
  );
  const [s, p] = [skips * unit * grow, plays * unit * grow];
  const num = { ...serif, position: "absolute", top: h / 2 - 21, fontSize: 32, lineHeight: "42px" } as const;
  return (
    <div style={{ position: "relative", height: h }}>
      <div style={{ position: "absolute", left: cx - 2 - s, width: s, height: h, backgroundColor: theme.bar }} />
      <div style={{ position: "absolute", left: cx, width: p, height: h, backgroundColor: theme.accent }} />
      <div style={{ ...num, left: cx - 14 - s - label, width: label, textAlign: "right", color: theme.muted }}>{fmt(Math.round(skips * grow))}</div>
      <div style={{ ...num, left: cx + 12 + p, color: theme.accent }}>{fmt(Math.round(plays * grow))}</div>
    </div>
  );
};

// One column per month: the plays I started in teal, the rest in grey
export const MonthBars: FC<{ readonly x: number; readonly w: number; readonly bottom: number; readonly h: number; readonly label: (day: string) => string }> = ({ x, w, bottom, h, label }) => {
  const t = useT();
  const months = data.constant.perMonth;
  const unit = h / Math.max(...months.map((m) => m.plays));
  return (
    <div style={{ position: "absolute", left: x, width: w, bottom, display: "flex", alignItems: "flex-end", gap: 12 }}>
      {months.map((m, i) => {
        const g = t(1 + i * 0.2, 1.9 + i * 0.2);
        return (
          <div key={m.month} style={{ flex: 1, textAlign: "center" }}>
            <div style={{ ...serif, fontSize: 36, opacity: g }}>{fmt(m.plays)}</div>
            <div style={{ height: (m.plays - m.picks) * unit * g, marginTop: 8, backgroundColor: theme.bar }} />
            <div style={{ height: m.picks * unit * g, backgroundColor: theme.accent }} />
            <div style={{ marginTop: 12, fontSize: 28, color: theme.muted }}>{label(m.month)}</div>
          </div>
        );
      })}
    </div>
  );
};

// Every year of my history as one axis, and for each comeback: played until, the gap, back again.
// `head` is the room above the first line.
export const Timeline: FC<{ readonly width: number; readonly height: number; readonly x0: number; readonly x1: number; readonly top: number; readonly gap: number; readonly head: number }> = ({ width, height, x0, x1, top, gap, head }) => {
  const t = useT();
  const { songs, yearsWithPlays } = data.comebacks;
  const y0 = Math.min(...songs.map((s) => yearOf(s.first)));
  const y1 = yearOf(data.to) + 1;
  const start = Date.UTC(y0, 0, 1);
  const at = (ms: number) => x0 + ((x1 - x0) * (ms - start)) / (Date.UTC(y1, 0, 1) - start);
  const years = Array.from({ length: y1 - y0 }, (_, k) => y0 + k);
  const step = Math.ceil(years.length / 13); // label every year, or every other one when it gets tight
  const bottom = top + (songs.length - 1) * gap + 45;
  return (
    <svg width={width} height={height} style={{ position: "absolute" }}>
      <g opacity={t(0.8)}>
        {years.map((y, k) => {
          const x = at(Date.UTC(y, 0, 1));
          const w = at(Date.UTC(y + 1, 0, 1)) - x;
          return (
            <g key={y}>
              {yearsWithPlays.includes(y) ? null : <rect x={x} y={top - head} width={w} height={bottom - top + head} fill={theme.faint} />}
              <line x1={x} x2={x} y1={top - head} y2={bottom} stroke={theme.rule} strokeWidth={2} />
              {k % step ? null : (
                <text x={x + w / 2} y={top - head - 17} textAnchor="middle" fontFamily={sansFont} fontSize={28} fill={theme.muted}>
                  ’{String(y).slice(2)}
                </text>
              )}
            </g>
          );
        })}
      </g>
      {songs.map((s, i) => {
        const a = 1.2 + i * 0.5;
        const y = top + i * gap;
        const [first, before, back] = [at(time(s.first)), at(time(s.before)), at(time(s.back))];
        return (
          <g key={s.title + s.artist}>
            <g opacity={t(a, a + 0.4)}>
              <line x1={first} x2={before} y1={y} y2={y} stroke={theme.muted} strokeWidth={3} />
              <circle cx={before} cy={y} r={9} fill={theme.muted} />
            </g>
            <line x1={before + 14} x2={before + 14 + Math.max(0, back - before - 30) * t(a + 0.4, a + 1.3)} y1={y} y2={y} stroke={theme.muted} strokeWidth={3} strokeDasharray="6 9" opacity={t(a + 0.4, a + 0.5)} />
            <circle cx={back} cy={y} r={13 * t(a + 1.2, a + 1.6)} fill={theme.accent} />
          </g>
        );
      })}
    </svg>
  );
};
const missing = () => {
  const { songs, yearsWithPlays } = data.comebacks;
  const y0 = Math.min(...songs.map((s) => yearOf(s.first)));
  return Array.from({ length: yearOf(data.to) - y0 }, (_, k) => y0 + k).some((y) => !yearsWithPlays.includes(y));
};
export const TimelineKey: FC<{ readonly before: string; readonly back: string; readonly noData: string }> = ({ before, back, noData }) => (
  <span style={{ display: "flex", gap: 30, fontSize: 28, color: theme.muted }}>
    <span>● {before}</span>
    <span><span style={{ color: theme.accent }}>●</span> {back}</span>
    {missing() ? (
      <span><span style={{ display: "inline-block", width: 24, height: 24, verticalAlign: -3, backgroundColor: theme.faint, border: `1px solid ${theme.rule}` }} /> {noData}</span>
    ) : null}
  </span>
);
