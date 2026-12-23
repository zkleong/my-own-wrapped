import type { FC, ReactNode } from "react";
import { captions as c } from "./captions";
import { data, fmt, gapLabel, monthName, short, type Item } from "./data";
import { BigTitle, Box, ellipsis, MonthBars, Names, Page, serif, SkipBars, theme, Timeline, TimelineKey, useT } from "./ui";

// 1600 x 900, for computers. On a page these end up about 800 px wide, so keep text at 28 or more.
const L = 90;
const R = 1510;
const title = { ...serif, fontSize: 80, lineHeight: 1.1, letterSpacing: -1 } as const;
const sub = { fontSize: 34, lineHeight: 1.4, color: theme.muted } as const;
const foot = { fontSize: 34, lineHeight: 1.4 } as const;

export const Intro: FC = () => {
  const t = useT();
  const digits = fmt(data.totals.minutes).length;
  return (
    <Page>
      <Box x={L} y={215} style={{ fontSize: 36, fontWeight: 600, color: theme.muted, opacity: t(0) }}>{c.intro.kicker}</Box>
      <Box x={L - 8} y={260} style={{ ...serif, fontSize: digits > 6 ? 250 : 290, lineHeight: 1.1, letterSpacing: -4, color: theme.accent }}>
        {fmt(Math.round(data.totals.minutes * t(0.5, 3)))}
      </Box>
      <Box x={L} y={590} style={{ ...serif, fontSize: 68, opacity: t(0.6) }}>{c.intro.unit}</Box>
      <Box x={1060} y={325} w={450} style={{ fontSize: 42, lineHeight: 1.45, opacity: t(3.4) }}>
        {c.intro.detail.map((line) => <div key={line}>{line}</div>)}
      </Box>
    </Page>
  );
};

const ROW_Y = 285;
const ROW_H = 98;
const RIGHT_AT = 3.6; // seconds: the right-hand list starts

const ListRow: FC<{ readonly r: Item; readonly x: number; readonly w: number; readonly at: number; readonly max: number; readonly mine: boolean; readonly isNew: boolean }> = ({ r, x, w, at, max, mine, isNew }) => {
  const t = useT();
  const o = t(at);
  return (
    <Box x={x} y={ROW_Y + (r.rank - 1) * ROW_H + (1 - o) * 14} w={w} style={{ opacity: o }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
        <span style={{ ...serif, fontSize: 40, width: 32, flexShrink: 0, color: mine ? theme.accent : theme.muted }}>{r.rank}</span>
        <Names title={short(r.title)} sub={short(r.subtitle)} size={36} subSize={28} gap={18} color={isNew ? theme.accent : undefined} />
        <span style={{ ...serif, fontSize: 38, color: mine ? theme.accent : theme.text }}>{fmt(r.value)}</span>
      </div>
      <div style={{ marginLeft: 50, marginTop: 8, height: 8, width: (w - 50) * (r.value / max) * t(at + 0.2, at + 1.1), backgroundColor: mine ? theme.accent : theme.bar }} />
    </Box>
  );
};

const Compare: FC<{ readonly heading: string; readonly wrapped: Item[]; readonly picks: Item[]; readonly w: number; readonly children: ReactNode }> = ({ heading, wrapped, picks, w, children }) => {
  const t = useT();
  const rx = R - w;
  const y = (rank: number) => ROW_Y + (rank - 1) * ROW_H + 26;
  const [x0, x1] = [L + w + 26, rx - 26];
  const m = (x0 + x1) / 2;
  const head = { fontSize: 32, fontWeight: 600, borderBottom: `2px solid ${theme.rule}`, paddingBottom: 12, display: "flex", justifyContent: "space-between" } as const;
  return (
    <Page>
      <Box x={L} y={75} style={{ ...title, opacity: t(0) }}>{heading}</Box>
      <Box x={L} y={200} w={w} style={{ ...head, opacity: t(0.3) }}>
        <span>{c.compare.wrapped}</span>
        <span style={{ fontWeight: 400, color: theme.muted }}>{c.compare.plays}</span>
      </Box>
      <Box x={rx} y={200} w={w} style={{ ...head, color: theme.accent, opacity: t(RIGHT_AT - 0.4) }}>
        <span>{c.compare.mine}</span>
        <span style={{ fontWeight: 400 }}>{c.compare.times}</span>
      </Box>
      {wrapped.map((r, i) => <ListRow key={r.id} r={r} x={L} w={w} at={0.7 + i * 0.25} max={wrapped[0].value} mine={false} isNew={false} />)}
      <svg width={1600} height={900} style={{ position: "absolute" }}>
        {picks.map((p, i) => {
          const from = wrapped.find((r) => r.id === p.id);
          if (!from) return null;
          const at = RIGHT_AT + i * 0.25;
          return (
            <path key={p.id} d={`M${x0},${y(from.rank)} C${m},${y(from.rank)} ${m},${y(p.rank)} ${x1},${y(p.rank)}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t(at, at + 0.9)} fill="none" stroke={theme.muted} strokeWidth={3} opacity={t(at, at + 0.1)} />
          );
        })}
      </svg>
      {picks.map((r, i) => (
        <ListRow key={r.id} r={r} x={rx} w={w} at={RIGHT_AT + 0.5 + i * 0.25} max={picks[0].value} mine isNew={!wrapped.some((o) => o.id === r.id)} />
      ))}
      <Box x={L} y={795} w={R - L} style={{ ...foot, opacity: t(RIGHT_AT + 3) }}>{children}</Box>
    </Page>
  );
};
export const Songs: FC = () => <Compare heading={c.songs.title} {...data.songs} w={655}>{c.songs.foot}</Compare>;
export const Artists: FC = () => <Compare heading={c.artists.title} {...data.artists} w={630}>{c.artists.foot}</Compare>;

export const SkipPlay: FC = () => {
  const t = useT();
  const cx = 905;
  return (
    <Page>
      <Box x={L} y={130} w={440} style={{ ...title, opacity: t(0) }}>{c.skipPlay.title}</Box>
      <Box x={L} y={330} w={420} style={{ ...sub, opacity: t(0.2) }}>{c.skipPlay.sub}</Box>
      <Box x={L} y={590} w={420} style={{ ...foot, opacity: t(4) }}>{c.skipPlay.foot}</Box>
      <Box x={cx - 215} y={85} w={200} style={{ fontSize: 28, color: theme.muted, textAlign: "right", opacity: t(0.8) }}>{c.skipPlay.skipped}</Box>
      <Box x={cx + 16} y={85} style={{ fontSize: 28, color: theme.accent, opacity: t(0.8) }}>{c.skipPlay.played}</Box>
      {data.skipPlay.map((r, i) => {
        const at = 1.1 + i * 0.3;
        return (
          <Box key={r.title + r.artist} x={0} y={140 + i * 113} w={1600} style={{ opacity: t(at) }}>
            <div style={{ marginLeft: 625, width: R - 625, marginBottom: 8, display: "flex" }}>
              <Names title={short(r.title)} sub={r.artist} size={34} subSize={28} gap={14} />
            </div>
            <SkipBars left={600} cx={cx} right={R} h={24} grow={t(at + 0.2, at + 1.1)} skips={r.skips} plays={r.plays} />
          </Box>
        );
      })}
    </Page>
  );
};

export const NeverLeft: FC = () => {
  const t = useT();
  return (
    <Page>
      <Box x={L} y={130} style={{ fontSize: 34, fontWeight: 600, color: theme.muted, opacity: t(0) }}>{c.neverLeft.kicker}</Box>
      <Box x={L} y={190} w={470} style={{ opacity: t(0.1) }}>
        <BigTitle size={80} lines={3} longSize={54} longLines={5}>{short(data.constant.title)}</BigTitle>
        <div style={{ ...sub, ...ellipsis, marginTop: 12 }}>{data.constant.artist}</div>
      </Box>
      <Box x={L} y={590} w={420} style={{ ...foot, opacity: t(4.2) }}>
        <div style={{ fontWeight: 600 }}>{c.neverLeft.foot}</div>
        <div style={{ color: theme.muted }}>{c.neverLeft.plays}</div>
        <div style={{ color: theme.accent }}>{c.neverLeft.picks}</div>
      </Box>
      <MonthBars x={610} w={R - 610} bottom={90} h={520} label={monthName} />
    </Page>
  );
};

export const WelcomeBack: FC = () => {
  const t = useT();
  const [x0, x1, top, gap] = [590, 1270, 345, 84];
  return (
    <Page>
      <Box x={L} y={75} style={{ ...title, opacity: t(0) }}>{c.welcomeBack.title}</Box>
      <Box x={L} y={175} style={{ ...sub, opacity: t(0.2) }}>{c.welcomeBack.sub}</Box>
      <Timeline width={1600} height={900} x0={x0} x1={x1} top={top} gap={gap} head={45} />
      {data.comebacks.songs.map((s, i) => (
        <div key={s.title + s.artist}>
          <Box x={L} y={top + i * gap - 38} w={x0 - L - 30} style={{ opacity: t(1.2 + i * 0.5) }}>
            <div style={{ ...ellipsis, fontSize: 34, lineHeight: 1.15, fontWeight: 600 }}>{short(s.title)}</div>
            <div style={{ ...ellipsis, fontSize: 28, lineHeight: 1.2, color: theme.muted }}>{s.artist}</div>
          </Box>
          <Box x={x1 + 40} y={top + i * gap - 38} style={{ opacity: t(2.4 + i * 0.5) }}>
            <div style={{ ...serif, fontSize: 36, lineHeight: 1.1, color: theme.accent }}>{gapLabel(s.gapDays)}</div>
            <div style={{ fontSize: 28, lineHeight: 1.2, color: theme.muted }}>{c.welcomeBack.since(s.playsSince)}</div>
          </Box>
        </div>
      ))}
      <Box x={L} y={790} w={R - L} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", opacity: t(5) }}>
        <span style={foot}>{c.welcomeBack.foot}</span>
        <TimelineKey {...c.welcomeBack} />
      </Box>
    </Page>
  );
};

export const TopFive: FC = () => {
  const t = useT();
  const w = 660;
  const list = (label: string, x: number, start: number, rows: Item[]) => (
    <>
      <Box x={x} y={225} w={w} style={{ fontSize: 32, fontWeight: 600, color: theme.muted, borderBottom: `2px solid ${theme.rule}`, paddingBottom: 12, opacity: t(start - 0.2) }}>{label}</Box>
      {rows.map((r, i) => (
        <Box key={r.id} x={x} y={305 + i * 88} w={w} style={{ display: "flex", gap: 22, alignItems: "baseline", opacity: t(start + i * 0.3) }}>
          <span style={{ ...serif, fontSize: 48, width: 38, flexShrink: 0, color: theme.accent }}>{r.rank}</span>
          <Names title={short(r.title)} sub={short(r.subtitle)} size={40} subSize={28} gap={22} />
        </Box>
      ))}
    </>
  );
  return (
    <Page>
      <Box x={L} y={80} style={{ ...title, fontSize: 96, color: theme.accent, opacity: t(0) }}>{c.topFive.title}</Box>
      {list(c.topFive.songs, L, 0.8, data.songs.picks)}
      {list(c.topFive.artists, R - w, 2.6, data.artists.picks)}
    </Page>
  );
};
