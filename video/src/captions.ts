import { data, fmt, short } from "./data";

// Every word in the videos. The numbers and names fill themselves in from your data; change the
// sentences to sound like you.
const [y0, y1] = [data.from.slice(0, 4), data.to.slice(0, 4)];
const year = y0 === y1 ? y1 : `${y0}–${y1}`;
const count = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
const { minutes } = data.totals;
const length = minutes >= 1440 ? count(Math.round(minutes / 1440), "day") : count(Math.max(1, Math.round(minutes / 60)), "hour");
const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const compare = ({ wrapped, picks }: typeof data.songs) => {
  const mine = picks.filter((p) => !wrapped.some((w) => w.id === p.id)).map((p) => short(p.title));
  const same = wrapped[0].id === picks[0]?.id;
  const top = same ? `${short(picks[0].title)} tops both.` : `${short(wrapped[0].title)} played the most.`;
  if (!mine.length && picks.length < wrapped.length) return top;
  if (!mine.length) return `${top} It's the same ${picks.length === 5 ? "five" : "list"} either way.`;
  return `${top} ${list(mine)} ${mine.length > 1 ? "are the ones" : "is the one"} I go looking for.`;
};

const most = data.skipPlay.reduce((a, b) => (b.plays > a.plays ? b : a), data.skipPlay[0]);
const months = data.constant.perMonth;
const present = months.filter((m) => m.plays > 0).length;
const sum = (k: "plays" | "picks") => months.reduce((n, m) => n + m[k], 0);

export const captions = {
  intro: {
    kicker: `My ${year} in music`,
    unit: "minutes of listening",
    detail: [
      `That's about ${length} straight.`,
      `${count(data.totals.plays, "play")}, ${count(data.totals.artists, "artist")}, and a whole lot of ${data.artists.wrapped[0].title}.`,
    ],
  },
  songs: { title: "My top songs", foot: compare(data.songs) },
  artists: {
    title: "My top artists",
    sub: "Everything I played on the left, and the ones I put on myself on the right.",
    foot: compare(data.artists),
  },
  compare: { wrapped: "My Spotify Wrapped", mine: "The ones I put on", plays: "plays", times: "times", out: "not in top 5" },
  skipPlay: {
    title: "Skip. Play. Repeat.",
    sub: "Songs I skip one day and play the next. It depends on the mood.",
    skipped: "skipped",
    played: "played",
    foot: most ? `${short(most.title)}: skipped ${count(most.skips, "time")}, played ${fmt(most.plays)}. I think I like it?` : "",
  },
  neverLeft: {
    kicker: present === months.length ? "The one that never left" : "The one that kept coming back",
    foot: present === months.length ? "Every single month. Huh." : `In ${present} of ${months.length} months. Huh.`,
    plays: count(sum("plays"), "play"),
    picks: `${count(sum("picks"), "time")} I put it on`,
  },
  welcomeBack: {
    title: "Welcome back",
    sub: `Songs I went back to after more than ${data.comebacks.minYears} years, and then kept playing.`,
    since: (n: number) => `${count(n, "play")} since`,
    foot: "I wonder what reminded me.",
    before: "last play before",
    back: "back again",
    noData: "no data",
  },
  topFive: { title: "My top 5", songs: "Songs", artists: "Artists" },
};
