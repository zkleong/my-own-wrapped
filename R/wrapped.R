# Turn a Spotify Extended Streaming History into the numbers behind the videos.
#
#   Rscript R/wrapped.R             reads data/ (or made-up data if data/ has no history in it)
#   Rscript R/wrapped.R some/folder reads that folder
# Folders inside it are read too.
#
# Writes video/src/data/wrapped.json. Settings are in config.json.
#
#   play   more than 30 seconds, which is what Spotify Wrapped counts
#   pick   a play I started: tapped the song, pressed play, or went back to it
#   skip   pressed next within the first 30 seconds
suppressPackageStartupMessages({
  library(jsonlite)
  library(dplyr)
  library(lubridate)
})

root <- dirname(dirname(normalizePath(sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1]))))
source(file.path(root, "R", "song_key.R"))
source(file.path(root, "R", "example_data.R"))
halt <- function(...) stop(..., call. = FALSE)

# ---- settings ----
cfg <- tryCatch(fromJSON(file.path(root, "config.json")), error = function(e)
  halt("config.json can't be read. Check for a missing comma or quote:\n", conditionMessage(e)))
absent <- setdiff(c("from", "to", "timezone", "comeback_years", "exclude_songs"), names(cfg))
if (length(absent)) halt("config.json is missing: ", paste(absent, collapse = ", "))
read_date <- function(name) {
  x <- as.character(cfg[[name]])
  d <- if (length(x) == 1 && grepl("^\\d{4}-\\d{2}-\\d{2}$", x)) as.Date(x, format = "%Y-%m-%d") else NA
  if (is.na(d)) halt("\"", name, "\" in config.json should be a real date written like 2026-01-31, not \"", x, "\".")
  d
}
from <- read_date("from")
to <- read_date("to")
if (from > to) halt("In config.json, \"from\" (", from, ") is after \"to\" (", to, ").")
if (to - from > 366) halt("The dates in config.json cover more than a year. The videos have room for one year at most.")
if (!isTRUE(cfg$timezone %in% OlsonNames()))
  halt("\"", cfg$timezone, "\" in config.json isn't a time zone. They look like Asia/Kuala_Lumpur or Europe/London.")
if (!is.numeric(cfg$comeback_years) || cfg$comeback_years <= 0) halt("\"comeback_years\" in config.json should be a number, like 3.")
PICKED <- c("clickrow", "playbtn", "backbtn")
TOP <- 5

# ---- read ----
args <- commandArgs(trailingOnly = TRUE)
dir <- if (length(args)) args[1] else file.path(root, "data")
history_files <- function(d) list.files(d, "^Streaming_History_Audio_.*\\.json$", full.names = TRUE, recursive = TRUE)
example <- FALSE
if (!length(history_files(dir))) {
  if (length(args)) halt("No Streaming_History_Audio_*.json files in ", dir)
  others <- setdiff(list.files(dir, recursive = TRUE), "README.md")
  if (length(others)) halt("There are files in data/, but none named Streaming_History_Audio_*.json. Unzip Spotify's download, ",
                           "and check it is the Extended streaming history. Found: ", paste(head(others, 5), collapse = ", "))
  message("No history in data/, so using MADE-UP data. These numbers aren't yours.")
  example <- TRUE
  dir <- tempfile("example")
  dir.create(dir)
  make_example(dir, from, to)
}
lines <- trimws(readLines(file.path(root, "background_artists.txt"), encoding = "UTF-8", warn = FALSE))
background <- lines[nzchar(lines) & !startsWith(lines, "#")]
covers <- read_covers(file.path(root, "covers.txt"))

keep <- c("ts", "ms_played", "track" = "master_metadata_track_name", "artist" = "master_metadata_album_artist_name",
          "spotify_track_uri", "reason_start", "reason_end", "incognito_mode")
read_history <- function(f) {
  d <- tryCatch(fromJSON(f), error = function(e) halt(basename(f), " can't be read. Try copying it from Spotify's download again."))
  if (!length(d)) return(NULL)
  if (!is.data.frame(d) || !all(keep %in% names(d))) halt(basename(f), " isn't in the format of Spotify's Extended streaming history.")
  select(d, all_of(keep))
}
files <- history_files(dir)
copies <- duplicated(tools::md5sum(files))
if (any(copies)) message("Skipping copies of the same file: ", paste(basename(files[copies]), collapse = ", "))
everything <- bind_rows(lapply(files[!copies], read_history))
if (!nrow(everything)) halt("The history files are empty.")
everything <- everything |>
  filter(!is.na(spotify_track_uri), !(incognito_mode %in% TRUE)) |>
  mutate(
    t = with_tz(ymd_hms(ts, tz = "UTC"), cfg$timezone),
    day = as.Date(t, tz = cfg$timezone),
    picked = reason_start %in% PICKED,
    song = song_key(track), # as Wrapped counts: remasters together, live and acoustic apart
    pkey = variant_key(track) # as I count: every version together
  ) |>
  left_join(covers, by = c("pkey", "artist")) |>
  mutate(partist = coalesce(group, artist)) |>
  arrange(t)
if (to > max(everything$day)) {
  to <- max(everything$day)
  message("Your history ends on ", to, ", so counting up to then.")
}
in_window <- function(d) filter(d, day >= from, day <= to)
totals <- everything |> in_window() |> filter(ms_played > 30000)
if (!nrow(totals)) halt("No plays between ", cfg$from, " and ", cfg$to, ". Check the dates in config.json.")

exclude <- variant_key(as.character(unlist(cfg$exclude_songs)))
unknown <- setdiff(exclude, everything$pkey)
if (length(unknown)) message("Not in your history, so nothing to leave out: ", paste(unknown, collapse = ", "), ". Check the spelling in config.json.")

music <- filter(everything, !(artist %in% background), !(pkey %in% exclude))
window <- in_window(music)
plays <- filter(window, ms_played > 30000)
if (!nrow(plays)) halt("Every play was left out. Check exclude_songs in config.json, and background_artists.txt.")
picks <- filter(plays, picked)
most <- function(x) names(which.max(table(x)))
# the original artist's most-played version names the song
title_of <- function(track, artist, partist) {
  own <- track[artist == partist[1]]
  display_title(most(if (length(own)) own else track))
}

# ---- top songs and artists: every play (Wrapped), and only the ones I put on ----
my_songs <- plays |>
  group_by(pkey, partist) |>
  summarise(
    plays = n(), picks = sum(picked), title = title_of(track, artist, partist),
    subtitle = paste(names(sort(-tapply(picked, artist, function(x) sum(x) + length(x) / 1e6))), collapse = " & "),
    .groups = "drop"
  )
songs <- list(
  wrapped = plays |>
    group_by(song, artist) |>
    summarise(value = n(), picks = sum(picked), title = display_title(most(track)), pkey = first(pkey),
              partist = first(partist), .groups = "drop") |>
    arrange(desc(value), desc(picks)) |> head(TOP) |>
    transmute(rank = row_number(), id = paste(pkey, partist), title, subtitle = artist, value, picks),
  picks = my_songs |>
    filter(picks > 0) |>
    arrange(desc(picks), desc(plays)) |> head(TOP) |>
    transmute(rank = row_number(), id = paste(pkey, partist), title, subtitle, value = picks, picks)
)
rank_artists <- function(d) d |>
  group_by(artist) |>
  summarise(value = n(), subtitle = display_title(most(track[song == most(song)])), .groups = "drop") |>
  left_join(count(plays, artist, name = "plays"), by = "artist") |>
  arrange(desc(value), desc(plays)) |> head(TOP) |>
  transmute(rank = row_number(), id = artist, title = artist, subtitle, value)

# ---- songs I skip and still play ----
skips <- filter(window, reason_end == "fwdbtn", ms_played <= 30000) |> count(pkey, partist, name = "skips")
skip_play <- inner_join(skips, my_songs, by = c("pkey", "partist")) |>
  filter(plays >= skips) |>
  arrange(desc(skips), desc(plays)) |> head(6) |>
  select(title, artist = partist, skips, plays)

# ---- the song that was there in the most months ----
month_of <- function(d) format(d, "%Y-%m-01")
months <- month_of(seq(floor_date(from, "month"), to, by = "month"))
star <- plays |>
  group_by(song, artist) |>
  summarise(n = n(), months = n_distinct(month_of(day)), title = display_title(most(track)), .groups = "drop") |>
  arrange(desc(months), desc(n)) |> head(1)
star_plays <- filter(plays, song == star$song, artist == star$artist)
constant <- list(title = star$title, artist = star$artist, perMonth = lapply(months, function(m) {
  k <- month_of(star_plays$day) == m
  list(month = m, plays = sum(k), picks = sum(star_plays$picked[k]))
}))

# ---- songs I put on again after years without a play ----
history <- filter(music, ms_played > 30000, day <= to) |>
  group_by(pkey, partist) |>
  mutate(before = lag(day), first = min(day), gap = as.integer(day - before)) |>
  ungroup()
comebacks <- history |>
  in_window() |>
  filter(picked, gap >= cfg$comeback_years * 365) |>
  group_by(pkey, partist) |> slice_max(gap, n = 1, with_ties = FALSE) |> ungroup()
comebacks$playsSince <- vapply(seq_len(nrow(comebacks)), function(i) with(comebacks[i, ],
  sum(plays$pkey == pkey & plays$partist == partist & plays$day >= day)), numeric(1))
comebacks <- comebacks |>
  filter(playsSince >= 2) |> arrange(desc(gap)) |> head(5) |>
  left_join(select(my_songs, pkey, partist, title), by = c("pkey", "partist")) |>
  transmute(title, artist = partist, first = as.character(first), before = as.character(before),
            back = as.character(day), gapDays = gap, playsSince)

# ---- write ----
out <- list(
  example = example, from = as.character(from), to = as.character(to),
  totals = list(plays = nrow(totals), picks = sum(totals$picked), minutes = round(sum(totals$ms_played) / 6e4),
                artists = n_distinct(plays$artist)),
  songs = songs,
  artists = list(wrapped = rank_artists(plays), picks = rank_artists(picks)),
  skipPlay = skip_play,
  constant = constant,
  comebacks = list(minYears = cfg$comeback_years, yearsWithPlays = I(sort(unique(year(history$day)))), songs = comebacks)
)
file <- file.path(root, "video", "src", "data", "wrapped.json")
write_json(out, file, auto_unbox = TRUE, pretty = TRUE)
with(out$totals, cat(sprintf("%s plays, %s picked by you, %s minutes, %s artists\nWrote %s\n", plays, picks, minutes, artists, file)))
if (!nrow(picks)) message("No songs you put on yourself, so the songs, artists and top 5 videos will be left out.")
if (!nrow(skip_play)) message("No songs you both skip and play, so that video will be left out.")
if (!nrow(comebacks)) message("No songs you went back to after ", cfg$comeback_years, " years, so \"Welcome back\" will be left out.")
