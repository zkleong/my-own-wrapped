# Wrapped counts a *song*, not a specific release: remasters, "feat." credits and the
# same recording on compilations/soundtracks are merged. Different recordings
# (acoustic, live, remix) stay separate.
song_key <- function(x) {
  x <- tolower(x)
  x <- gsub("\\s*[\\(\\[](feat\\.?|with|ft\\.?) [^\\)\\]]*[\\)\\]]", "", x, perl = TRUE)
  x <- gsub("\\s*-\\s*(\\d{4}\\s*)?(digital(ly)?\\s*)?remaster(ed)?(\\s*\\d{4})?(\\s*version)?$", "", x, perl = TRUE)
  x <- gsub("\\s*[\\(\\[](\\d{4}\\s*)?remaster(ed)?(\\s*\\d{4})?[\\)\\]]", "", x, perl = TRUE)
  x <- gsub("\\s*-\\s*(single|radio edit|mono|stereo)( version)?$", "", x, perl = TRUE)
  trimws(x)
}

# Shorter titles for the videos: drop release tags that don't change which song it is
display_title <- function(x) {
  x <- gsub("\\s*\\((feat\\.?|with) [^)]*\\)", "", x, perl = TRUE)
  x <- gsub("\\s*\\((Taylor.s Version|From The Vault)\\)", "", x, perl = TRUE)
  x <- gsub("\\s*-\\s*From \"([^\"]+)\"", " (\\1)", x, perl = TRUE)
  x <- gsub("\\s*-\\s*(\\d{4}\\s*)?Remaster(ed)?(\\s*\\d{4})?$", "", x, perl = TRUE)
  x <- gsub("^(.+?)\\s*\\(\\1[^)]*\\)$", "\\1", x, perl = TRUE) # "Na Na Na (Na Na Na Na...)" -> "Na Na Na"
  trimws(x)
}

# Every version of a song by the same artist is one song.
# Drops every bracketed part and anything after
# " - ": Taylor's Version, acoustic/live/remix, "From ... Soundtrack", edits, part numbers.
variant_key <- function(x) {
  x <- song_key(x)
  x <- gsub("\\s*[\\(\\[][^\\)\\]]*[\\)\\]]", "", x, perl = TRUE)
  x <- sub("\\s+-\\s+.*$", "", x, perl = TRUE)
  trimws(gsub("\\s+", " ", x))
}

# Covers listed in covers.txt (next to this file): one row per (song, artist) with `group`, the
# original artist, so every cover of a song can be counted as that one song.
read_covers <- function(path) {
  lines <- trimws(readLines(path, warn = FALSE))
  lines <- lines[nzchar(lines) & !startsWith(lines, "#")]
  if (!length(lines)) return(data.frame(pkey = character(), artist = character(), group = character()))
  do.call(rbind, lapply(strsplit(lines, "\\|"), function(p) {
    p <- trimws(p)
    data.frame(pkey = p[1], artist = p[-1], group = p[2])
  }))
}
