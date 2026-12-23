import type { FC } from "react";
import { Composition } from "remotion";
import { data } from "./data";
import * as tall from "./tall";
import * as wide from "./wide";

// The videos in order, with their length in seconds: [tall, wide]. One without data is left out.
const videos = [
  { id: "1-intro", scene: "Intro", seconds: [8, 8], show: true },
  { id: "2-songs", scene: "Songs", seconds: [18, 14], show: data.songs.picks.length > 0 },
  { id: "3-artists", scene: "Artists", seconds: [13, 13], show: data.artists.picks.length > 0 },
  { id: "4-skip-play", scene: "SkipPlay", seconds: [11, 11], show: data.skipPlay.length > 0 },
  { id: "5-never-left", scene: "NeverLeft", seconds: [10, 10], show: true },
  { id: "6-welcome-back", scene: "WelcomeBack", seconds: [13, 13], show: data.comebacks.songs.length > 0 },
  { id: "7-top-five", scene: "TopFive", seconds: [11, 11], show: data.songs.picks.length > 0 },
] as const;
const FPS = 30;

export const RemotionRoot: FC = () => (
  <>
    {videos.filter((v) => v.show).flatMap(({ id, scene, seconds }) => [
      <Composition key={`tall-${id}`} id={`tall-${id}`} component={tall[scene]} durationInFrames={seconds[0] * FPS} fps={FPS} width={1080} height={1920} />,
      <Composition key={`wide-${id}`} id={`wide-${id}`} component={wide[scene]} durationInFrames={seconds[1] * FPS} fps={FPS} width={1600} height={900} />,
    ])}
  </>
);
