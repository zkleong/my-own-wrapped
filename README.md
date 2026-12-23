# My own Wrapped

Make your own version of Spotify Wrapped, as short videos, from your own listening history.

Spotify Wrapped counts every play. Your listening history also says how each play started, so this
puts two lists side by side: everything you played, and the songs you put on yourself. It also finds
the songs you skip and still play, the one that was there every month, and the ones you went back to
after years.

You get up to seven videos, each in a wide version for computers and a tall one for phones. See mine at
[zkleong.com/blog/spotify-2026](https://zkleong.com/blog/spotify-2026/).

There is no real listening data in this repository. The bands in the example are made up.

## What you need

- [R](https://cran.r-project.org/) 4.1 or newer, with three packages: `install.packages(c("jsonlite", "dplyr", "lubridate"))`
- [Node.js](https://nodejs.org/) 20.19 or newer (22.13 or newer if you have version 22)
- A computer that [Remotion supports](https://www.remotion.dev/docs/): Windows, macOS 15 or newer, or a recent Linux
  such as Ubuntu 22.04

Tested on Windows and Linux. It should work on a Mac too, but I haven't been able to test that yet.

On Windows, if `Rscript` isn't found, open `R/wrapped.R` in RStudio or Positron and run the same command in its
terminal, or use the full path, such as `& "C:\Program Files\R\R-4.5.2\bin\Rscript.exe" R/wrapped.R`. On Linux, if the
videos don't start, install [these packages](https://www.remotion.dev/docs/miscellaneous/linux-dependencies).

## Try it with the made-up data

```sh
cd video
npm install
npm run stills    # a picture of every video, in video/out
npm run render    # the videos themselves
```

The videos land in `video/out/wide` and `video/out/tall`. They take a few minutes, longer on an older computer. The
first run also downloads a browser, which Remotion uses to draw them.

## Use your own data

1. **Ask Spotify for it.** On your [account privacy page](https://www.spotify.com/account/privacy/), request
   your *Extended streaming history*. It can take up to 30 days to arrive.
2. **Put the files in `data/`.** Unzip the download first. The files that count are named
   `Streaming_History_Audio_*.json`, and it's fine to leave them in their folder.
3. **Set your dates and time zone** in `config.json`, up to a year. Dates look like `2026-01-31` and time zones like `Asia/Kuala_Lumpur`.
4. **Count.** From the main folder:

   ```sh
   Rscript R/wrapped.R
   ```

5. **Render.** From `video/`, run `npm install` if you haven't yet, then `npm run stills` for a quick look and
   `npm run render` for the videos. To do just one: `npm run render -- wide-2-songs`.

`npm run dev` opens the videos in your browser, so you can see changes as you make them.

## Make it yours

| To change | Edit |
|---|---|
| The words in the videos | `video/src/captions.ts` |
| Colours and fonts | the top of `video/src/ui.tsx` |
| Dates, time zone, songs to leave out | `config.json` |
| Covers to count with the original song | `covers.txt` |
| Sleep and rain sounds to leave out | `background_artists.txt` |

To leave out a song, add its title: `"exclude_songs": ["Some Song"]`. Every song with that title is left out of the lists,
and still counts in your total plays and minutes.

## How it counts

- A **play** is anything over 30 seconds.
- **The ones I put on** are plays where you tapped the song, pressed play or went back to it. The rest came on by
  themselves, from autoplay, shuffle or a playlist. The data can't tell those apart.
- **Versions:** the Wrapped list counts remasters as one song, and live or acoustic versions separately. The ones I put on
  count every version by the same artist as one song.
- **Welcome back** is for songs you put on yourself after 3 years without a play, and played at least twice since. Change
  the years with `comeback_years` in `config.json`.
- A **skip** is pressing next within the first 30 seconds.
- The Wrapped list is worked out from your data, so it can differ a little from the one Spotify showed you, for
  example when songs are tied.
- A video is left out when there is nothing to show in it, such as no songs you went back to.
- Private sessions and podcasts are left out.
- Titles in other scripts, like Chinese or Arabic, and emoji use your computer's own fonts, so they can look a little
  different from one computer to another.

## Keep your data private

Spotify's files include your IP address, your country and the time of every play. Git ignores everything in `data/`
and the numbers made from it, so they won't be uploaded by accident. The finished videos are ignored too.

While `npm run dev` is running, others on the same Wi-Fi may be able to open it, so stop it when you're done.

## Licence

The code here is under the [MIT licence](LICENSE).

The videos are made with [Remotion](https://www.remotion.dev/), which `npm install` downloads. It isn't part of this
repository and has [its own licence](https://www.remotion.dev/docs/license): free for individuals, non-profits and
companies of up to 3 people, while larger companies need a paid one.

This is a personal project and isn't connected to Spotify. AI helped write the code.
