# Made-up listening history in the same shape as Spotify's export, so everything runs without
# real data. The artists and songs are invented.
make_example <- function(dir, from, to) {
  set.seed(1)
  songs <- read.csv(text = "
track,artist,weight,pick,skip
Paper Lanterns,The Night Ferries,9,.55,.05
Slow Train Home,The Night Ferries,7,.5,.08
Kettle On,Marlow & June,6,.1,.15
Blue Umbrella,Ada Finch,6,.35,.1
Left My Keys,Ada Finch,5,.3,.12
Sunday Shoes,Cardigan Club,6,.06,.3
Moonlit Laundry,Cardigan Club,4,.1,.28
Window Seat,Tomas Vale,3,.7,.03
Good Morning Ghost,Tomas Vale,3,.65,.03
Eleven Bridges,Harbour Lights,5,.05,.25
Salt and Honey,Harbour Lights,4,.12,.22
Postcards,Ines Rowe,3,.4,.1
Tiny Fires,Ines Rowe,3,.35,.18
Bicycle Weather,Oskar Lund,3,.15,.2
Second Breakfast,Oskar Lund,2,.2,.1
", strip.white = TRUE)
  old <- data.frame(
    track = c("Polaroid Summer", "Hallway Dancing", "Northbound", "Cassette Heart"),
    artist = c("Velvet Parade", "Juno Park", "Velvet Parade", "Milo Hart")
  )
  from <- as.Date(from); to <- as.Date(to)
  days <- seq(from - 365 * 5, to, by = "day")
  recent <- days >= from
  n <- rpois(length(days), ifelse(recent, 8, 1.5)) * rbinom(length(days), 1, .75)
  day <- rep(days, n)
  k <- sample(nrow(songs), length(day), TRUE, songs$weight)
  picked <- runif(length(day)) < songs$pick[k]
  skipped <- !picked & runif(length(day)) < songs$skip[k]
  row <- function(day, track, artist, picked, skipped) data.frame(
    ts = format(as.POSIXct(paste(day, "08:00:00"), tz = "UTC") + sample(12 * 3600, length(day), TRUE), "%Y-%m-%dT%H:%M:%SZ"),
    ms_played = ifelse(skipped, sample(2000:20000, length(day), TRUE), sample(150000:260000, length(day), TRUE)),
    master_metadata_track_name = track, master_metadata_album_artist_name = artist,
    spotify_track_uri = paste0("spotify:track:example", match(track, unique(c(songs$track, old$track)))),
    reason_start = ifelse(picked, "clickrow", "trackdone"),
    reason_end = ifelse(skipped, "fwdbtn", "trackdone"), incognito_mode = FALSE
  )
  # songs that went quiet for years and then came back
  back <- do.call(rbind, lapply(seq_len(nrow(old)), function(i) {
    d <- c(from - 365 * 5 + i * 60, from - 365 * 3 - i * 40, from + i * 45 + c(0, 3, 9, 20)[1:(1 + i %% 3 + 1)])
    row(d, old$track[i], old$artist[i], TRUE, FALSE)
  }))
  out <- rbind(row(day, songs$track[k], songs$artist[k], picked, skipped), back)
  jsonlite::write_json(out, file.path(dir, "Streaming_History_Audio_example.json"), auto_unbox = TRUE)
}
