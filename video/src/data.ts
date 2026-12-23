import json from "./data/wrapped.json";

// Written by ../../R/wrapped.R
export type Item = {
  readonly rank: number;
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly value: number;
  readonly picks?: number;
};
type Lists = { readonly wrapped: Item[]; readonly picks: Item[] };
type Data = {
  readonly example: boolean; // made-up numbers
  readonly from: string;
  readonly to: string;
  readonly totals: { readonly plays: number; readonly picks: number; readonly minutes: number; readonly artists: number };
  readonly songs: Lists;
  readonly artists: Lists;
  readonly skipPlay: { readonly title: string; readonly artist: string; readonly skips: number; readonly plays: number }[];
  readonly constant: {
    readonly title: string;
    readonly artist: string;
    readonly perMonth: { readonly month: string; readonly plays: number; readonly picks: number }[];
  };
  readonly comebacks: {
    readonly minYears: number;
    readonly yearsWithPlays: number[];
    readonly songs: {
      readonly title: string;
      readonly artist: string;
      readonly first: string;
      readonly before: string;
      readonly back: string;
      readonly gapDays: number;
      readonly playsSince: number;
    }[];
  };
};
export const data = json as unknown as Data;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const yearOf = (day: string) => Number(day.slice(0, 4));
export const monthName = (day: string) => MONTHS[Number(day.slice(5, 7)) - 1];
export const fmt = (n: number) => n.toLocaleString("en-US");
// "Cups (When I'm Gone) - Pop Version" -> "Cups"
export const short = (title: string) => title.replace(/\s*[([].*$/, "").replace(/\s+-\s+.*$/, "") || title;
export const gapLabel = (days: number) => {
  const months = Math.round(days / 30.44);
  const [y, m] = [Math.floor(months / 12), months % 12];
  return m ? `${y} yr ${m} mo` : `${y} years`;
};
