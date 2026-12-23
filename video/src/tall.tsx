import type { FC } from "react";
import { interpolateColors } from "remotion";
import { captions as c } from "./captions";
import { data, fmt, gapLabel, monthName, short, type Item } from "./data";
import { BigTitle, Box, ellipsis, MonthBars, Names, Page, serif, SkipBars, theme, Timeline, TimelineKey, useT } from "./ui";

// 1080 x 1920, for phones and stories. The top and bottom are left empty: apps put buttons there.
const L = 70;
const R = 1010;
const W = R - L;
const foot = { fontSize: 40, lineHeight: 1.4, borderTop: `2px solid ${theme.rule}`, paddingTop: 26 } as const;

const Heading: FC<{ readonly title: string; readonly sub?: string }> = ({ title, sub }) => {
  const t = useT();
  return (
    <Box x={L} y={230} w={W}>
      <div style={{ ...serif, fontSize: 88, lineHeight: 1.1, opacity: t(0) }}>{title}</div>
      {sub ? <div style={{ marginTop: 14, fontSize: 36, lineHeight: 1.35, color: theme.muted, opacity: t(0.2) }}>{sub}</div> : null}
    </Box>
  );
};

export const Intro: FC = () => {
  const t = useT();
  const digits = fmt(data.totals.minutes).length;
  return (
    <Page>
      <Box x={L} y={600} w={W}>
        <div style={{ fontSize: 42, fontWeight: 600, color: theme.muted, opacity: t(0) }}>{c.intro.kicker}</div>
        <div style={{ ...serif, fontSize: digits > 6 ? 240 : 290, lineHeight: 1.15, letterSpacing: -4, color: theme.accent }}>{fmt(Math.round(data.totals.minutes * t(0.5, 3)))}</div>
        <div style={{ ...serif, fontSize: 80, opacity: t(0.6) }}>{c.intro.unit}</div>
        <div style={{ marginTop: 80, fontSize: 50, lineHeight: 1.4, opacity: t(3.4) }}>{c.intro.detail.join(" ")}</div>
      </Box>
    </Page>
  );
};

// Wrapped's list turns into mine: bars shrink to the plays I started, then the songs change places
const SONG_Y = 640;
const SONG_H = 165;
const songRows = [
  ...data.songs.wrapped.map((w) => ({ ...w, to: data.songs.picks.find((p) => p.id === w.id), inWrapped: true })),
  ...data.songs.picks.filter((p) => !data.songs.wrapped.some((w) => w.id === p.id)).map((p) => ({ ...p, to: p as Item | undefined, inWrapped: false })),
];
const songMax = data.songs.wrapped[0].value;

export const Songs: FC = () => {
  const t = useT();
  const [flip, shrink, leave, move, arrive] = [t(4.7, 5.3), t(5.8, 8.2), t(9.2, 10.2), t(10, 11.2), t(11, 12)];
  const heading = { ...serif, fontSize: 88, lineHeight: 1.1 } as const;
  const unit = { fontSize: 34, fontWeight: 600, textAlign: "right" } as const;
  return (
    <Page>
      <Box x={L} y={230} style={{ fontSize: 38, fontWeight: 600, color: theme.muted, opacity: t(0) }}>{c.songs.title}</Box>
      <Box x={L} y={290} style={{ ...heading, opacity: t(0) * (1 - flip) }}>{c.compare.wrapped}</Box>
      <Box x={L} y={290} style={{ ...heading, color: theme.accent, opacity: flip }}>{c.compare.mine}</Box>
      <Box x={L} y={540} w={W} style={{ ...unit, color: theme.muted, opacity: t(0.4) * (1 - flip) }}>{c.compare.plays}</Box>
      <Box x={L} y={540} w={W} style={{ ...unit, color: theme.accent, opacity: flip }}>{c.compare.times}</Box>
      {songRows.map((r, i) => {
        const end = r.to?.rank ?? r.rank;
        const picks = r.to?.value ?? r.picks ?? 0;
        const value = r.inWrapped ? r.value + (picks - r.value) * shrink : r.value;
        const enter = t(0.5 + i * 0.25);
        const opacity = r.inWrapped ? enter * (r.to ? 1 : 1 - leave) : arrive;
        const tint = r.inWrapped ? shrink : 1;
        return (
          <Box key={r.id} x={L + (r.inWrapped ? (r.to ? 0 : leave * 200) : (arrive - 1) * 200)} y={SONG_Y + (r.rank + (end - r.rank) * move - 1) * SONG_H} w={W} style={{ opacity }}>
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <span style={{ ...serif, fontSize: 64, width: 44, color: theme.accent }}>{Math.round(r.rank + (end - r.rank) * move)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...ellipsis, fontSize: 50, lineHeight: 1.15, fontWeight: 600 }}>{short(r.title)}</div>
                <div style={{ ...ellipsis, fontSize: 36, color: theme.muted }}>{r.subtitle}</div>
              </div>
              <span style={{ ...serif, fontSize: 60, color: interpolateColors(tint, [0, 1], [theme.text, theme.accent]) }}>{fmt(Math.round(value))}</span>
            </div>
            <div style={{ marginLeft: 70, marginTop: 8, height: 8, width: (W - 70) * Math.min(1, value / songMax) * (r.inWrapped ? t(0.7 + i * 0.25, 1.8 + i * 0.25) : 1), backgroundColor: interpolateColors(tint, [0, 1], [theme.bar, theme.accent]) }} />
          </Box>
        );
      })}
      <Box x={L} y={SONG_Y + 5 * SONG_H + 30} w={W} style={{ ...foot, opacity: t(13) }}>{c.songs.foot}</Box>
    </Page>
  );
};

// Both rankings with a line for each artist. The bottom row holds the ones outside a top 5.
export const Artists: FC = () => {
  const t = useT();
  const { wrapped, picks } = data.artists;
  const added = picks.filter((p) => !wrapped.some((w) => w.id === p.id));
  const gone = wrapped.filter((w) => !picks.some((p) => p.id === w.id));
  const [top, pitch, lx, rx] = [660, 145, 420, 660];
  const outY = top + 5 * pitch + 30;
  const y = (rank: number) => top + (rank - 1) * pitch;
  const spread = (items: Item[], id: string) => outY + (items.findIndex((r) => r.id === id) - (items.length - 1) / 2) * 42;
  const lines = [
    ...wrapped.map((w) => ({ id: w.id, a: y(w.rank), b: picks.find((p) => p.id === w.id)?.rank, isNew: false })),
    ...added.map((p) => ({ id: p.id, a: spread(added, p.id), b: p.rank as number | undefined, isNew: true })),
  ];
  const outH = Math.max(added.length, gone.length) * 21;
  const name = (r: Item, left: boolean, o: number) => (
    <div key={r.id} style={{ position: "absolute", top: y(r.rank) - 28, opacity: o, ...(left ? { right: 1080 - lx + 28, maxWidth: 290, textAlign: "right" } : { left: rx + 28, maxWidth: R - rx - 20 }) }}>
      <div style={{ ...ellipsis, fontSize: 36, lineHeight: 1.15, fontWeight: 600 }}>{r.title}</div>
      <div style={{ ...ellipsis, fontSize: 28, color: theme.muted }}>
        {left ? `${fmt(r.value)} ${c.compare.plays}` : <><span style={{ color: theme.accent }}>{fmt(r.value)}</span> {c.compare.times} · {short(r.subtitle)}</>}
      </div>
    </div>
  );
  const out = { fontSize: 28, color: theme.muted, whiteSpace: "nowrap" } as const;
  return (
    <Page>
      <Heading title={c.artists.title} sub={c.artists.sub} />
      <Box x={L} y={530} w={lx - L} style={{ fontSize: 30, fontWeight: 600, textAlign: "right", color: theme.muted, opacity: t(0.8) }}>{c.compare.wrapped}</Box>
      <Box x={rx} y={530} style={{ fontSize: 30, fontWeight: 600, color: theme.accent, opacity: t(2.8) }}>{c.compare.mine}</Box>
      {[1, 2, 3, 4, 5].map((k) => <Box key={k} x={L} y={y(k) - 24} style={{ ...serif, fontSize: 38, color: theme.muted, opacity: t(0.8) }}>{k}</Box>)}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {added.length ? <line x1={L} x2={R} y1={outY - outH - 30} y2={outY - outH - 30} stroke={theme.rule} strokeWidth={2} opacity={t(0.8)} /> : null}
        {lines.map(({ id, a, b, isNew }, i) => {
          const end = b ? y(b) : spread(gone, id);
          const color = isNew ? theme.accent : theme.muted;
          const m = (lx + rx) / 2;
          return (
            <g key={id} opacity={t(1 + i * 0.2)}>
              <clipPath id={`clip${i}`}><rect x={0} y={0} height={1920} width={lx + (rx - lx + 20) * t(3, 4.4)} /></clipPath>
              <path clipPath={`url(#clip${i})`} d={`M${lx},${a} C${m},${a} ${m},${end} ${rx},${end}`} fill="none" stroke={color} strokeWidth={isNew ? 5 : 3} strokeDasharray={b ? undefined : "6 9"} />
              <circle cx={lx} cy={a} r={8} fill={color} />
              <circle cx={rx} cy={end} r={8 * t(4, 4.4)} fill={color} />
            </g>
          );
        })}
      </svg>
      {wrapped.map((r, i) => name(r, true, t(1 + i * 0.2)))}
      {picks.map((r, i) => name(r, false, t(3.9 + i * 0.15)))}
      {added.map((r) => <div key={r.id} style={{ ...out, position: "absolute", right: 1080 - lx + 28, top: spread(added, r.id) - 21, opacity: t(2.8) }}>{r.title}</div>)}
      {gone.map((r) => <Box key={r.id} x={rx + 28} y={spread(gone, r.id) - 21} style={{ ...out, opacity: t(4.2) }}>{r.title}</Box>)}
      {added.length ? <Box x={L} y={outY + outH + 8} w={W} style={{ ...out, textAlign: "center", opacity: t(0.8) }}>{c.compare.out}</Box> : null}
      <Box x={L} y={outY + outH + 70} w={W} style={{ ...foot, opacity: t(5.4) }}>{c.artists.foot}</Box>
    </Page>
  );
};

export const SkipPlay: FC = () => {
  const t = useT();
  const cx = 400;
  return (
    <Page>
      <Heading title={c.skipPlay.title} sub={c.skipPlay.sub} />
      <Box x={cx - 215} y={530} w={200} style={{ fontSize: 30, color: theme.muted, textAlign: "right", opacity: t(0.8) }}>{c.skipPlay.skipped}</Box>
      <Box x={cx + 16} y={530} style={{ fontSize: 30, color: theme.accent, opacity: t(0.8) }}>{c.skipPlay.played}</Box>
      {data.skipPlay.map((r, i) => {
        const at = 1.1 + i * 0.35;
        return (
          <Box key={r.title + r.artist} x={0} y={610 + i * 145} w={1080} style={{ opacity: t(at) }}>
            <div style={{ marginLeft: L, width: W, marginBottom: 8, display: "flex" }}>
              <Names title={short(r.title)} sub={r.artist} size={38} subSize={30} gap={14} />
            </div>
            <SkipBars left={L - 20} cx={cx} right={R} h={24} grow={t(at + 0.2, at + 1.1)} skips={r.skips} plays={r.plays} />
          </Box>
        );
      })}
      <Box x={L} y={630 + data.skipPlay.length * 145} w={W} style={{ ...foot, opacity: t(4.2) }}>{c.skipPlay.foot}</Box>
    </Page>
  );
};

export const NeverLeft: FC = () => {
  const t = useT();
  return (
    <Page>
      <Box x={L} y={230} w={W}>
        <div style={{ fontSize: 38, fontWeight: 600, color: theme.muted, opacity: t(0) }}>{c.neverLeft.kicker}</div>
        <div style={{ marginTop: 14, opacity: t(0.1) }}><BigTitle size={108} lines={2} longSize={72} longLines={4}>{short(data.constant.title)}</BigTitle></div>
        <div style={{ ...ellipsis, fontSize: 46, marginTop: 14, color: theme.muted, opacity: t(0.3) }}>{data.constant.artist}</div>
      </Box>
      <MonthBars x={L} w={W} bottom={560} h={540} label={monthName} />
      <Box x={L} y={1420} w={W} style={{ fontSize: 42, lineHeight: 1.4, opacity: t(4.2) }}>
        <div style={{ fontSize: 54, fontWeight: 600 }}>{c.neverLeft.foot}</div>
        <span style={{ color: theme.muted }}>{c.neverLeft.plays} · </span>
        <span style={{ color: theme.accent }}>{c.neverLeft.picks}</span>
      </Box>
    </Page>
  );
};

export const WelcomeBack: FC = () => {
  const t = useT();
  const [top, gap] = [740, 155];
  const { songs } = data.comebacks;
  return (
    <Page>
      <Heading title={c.welcomeBack.title} sub={c.welcomeBack.sub} />
      <Timeline width={1080} height={1920} x0={L} x1={R} top={top} gap={gap} head={95} />
      {songs.map((s, i) => (
        <Box key={s.title + s.artist} x={L} y={top + i * gap - 78} w={W} style={{ display: "flex", alignItems: "baseline", gap: 14, opacity: t(1.2 + i * 0.5) }}>
          <Names title={short(s.title)} sub={s.artist} size={38} subSize={30} gap={14} />
          <span style={{ ...serif, fontSize: 36, color: theme.accent, whiteSpace: "nowrap", opacity: t(2.4 + i * 0.5) }}>{gapLabel(s.gapDays)}</span>
        </Box>
      ))}
      <Box x={L} y={top + songs.length * gap - 40} w={W} style={{ ...foot, opacity: t(5) }}>
        <div style={{ marginBottom: 20 }}>{c.welcomeBack.foot}</div>
        <TimelineKey {...c.welcomeBack} />
      </Box>
    </Page>
  );
};

export const TopFive: FC = () => {
  const t = useT();
  const list = (label: string, y: number, start: number, rows: Item[]) => (
    <Box x={L} y={y} w={W}>
      <div style={{ fontSize: 34, fontWeight: 600, color: theme.muted, borderBottom: `2px solid ${theme.rule}`, paddingBottom: 12, opacity: t(start - 0.2) }}>{label}</div>
      {rows.map((r, i) => (
        <div key={r.id} style={{ display: "flex", gap: 24, alignItems: "baseline", marginTop: 18, opacity: t(start + i * 0.3) }}>
          <span style={{ ...serif, fontSize: 54, lineHeight: 1.2, width: 42, flexShrink: 0, color: theme.accent }}>{r.rank}</span>
          <Names title={short(r.title)} sub={short(r.subtitle)} size={46} subSize={32} gap={24} />
        </div>
      ))}
    </Box>
  );
  return (
    <Page>
      <Box x={L} y={260} style={{ ...serif, fontSize: 124, lineHeight: 1.1, color: theme.accent, opacity: t(0) }}>{c.topFive.title}</Box>
      {list(c.topFive.songs, 500, 0.8, data.songs.picks)}
      {list(c.topFive.artists, 1060, 2.6, data.artists.picks)}
    </Page>
  );
};
