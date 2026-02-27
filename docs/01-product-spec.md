# 1. Product Specification — LegalPlay Audio Player

## 1.1 Product Overview

**LegalPlay** is a cross-platform mobile-first audio player that combines two
playback modes in a single, unified experience:

| Mode | Source | Connectivity | Rights model |
|---|---|---|---|
| **Stream** | YouTube search → official embed/player API | Online only | YouTube ToS — streaming only, no caching |
| **Local / Offline** | User-imported files (owned / purchased / licensed) | Offline OK | User attests ownership or valid license |

The app **never** downloads, extracts, or caches audio from YouTube. All YouTube
playback happens through the official iframe / player API in a WebView.

---

## 1.2 Features List

### Core (MVP)
1. **YouTube Search & Stream** — search via YouTube Data API v3, play results
   through the official YouTube iframe player (streaming only).
2. **Local File Import** — import audio from the device file system (mp3, m4a,
   flac, wav, ogg, aac).
3. **Offline Playback** — play locally-imported files without network.
4. **Playlist Management** — create, edit, reorder, delete playlists mixing
   local files only (YouTube items are stream-only bookmarks).
5. **Background Playback** — continue audio when the app is backgrounded
   (local files); YouTube background playback subject to YouTube Premium.
6. **Metadata Tagging** — read and edit ID3/Vorbis tags on local files;
   display YouTube metadata from the API.
7. **Now Playing UI** — playback controls, seek bar, artwork, queue management.

### Post-MVP
8. **Purchased Music Import** — guided flow to import from iTunes Store,
   Bandcamp, Amazon Music downloads, etc.
9. **Cloud Sync** (optional backend) — sync playlists & metadata across devices
   via user account.
10. **Equalizer / Audio Effects** — parametric EQ, playback speed control.
11. **Sleep Timer & Alarm** — schedule playback stop/start.
12. **CarPlay / Android Auto** — media session integration.
13. **Widgets** — home screen playback controls.

---

## 1.3 User Stories & Acceptance Criteria

### US-1: YouTube Search
**As a** user, **I want to** search YouTube from within the app **so that** I
can find and stream music.

| # | Acceptance Criteria |
|---|---|
| AC-1 | User enters a query; app calls YouTube Data API `search.list` with `type=video` and `videoCategoryId=10` (Music). |
| AC-2 | Results display title, channel, thumbnail, duration. |
| AC-3 | Tapping a result opens the YouTube iframe player — no download occurs. |
| AC-4 | Errors (quota exceeded, network) display user-friendly messages. |

### US-2: YouTube Streaming Playback
**As a** user, **I want to** stream a YouTube video's audio through the
official player **so that** I can listen without violating any terms.

| # | Acceptance Criteria |
|---|---|
| AC-1 | Playback uses the YouTube IFrame Player API inside a WebView. |
| AC-2 | No raw audio/video stream URL is extracted or cached. |
| AC-3 | Player controls (play, pause, seek) map to IFrame API methods. |
| AC-4 | If the video is unavailable/restricted, a clear message is shown. |

### US-3: Local File Import
**As a** user, **I want to** import audio files I own from my device **so that**
I can play them in the app.

| # | Acceptance Criteria |
|---|---|
| AC-1 | User taps "Import" and is presented with a file picker (scoped storage / document picker). |
| AC-2 | Supported formats: mp3, m4a, flac, wav, ogg, aac. |
| AC-3 | File is copied to the app's private storage and indexed in the local DB. |
| AC-4 | Metadata (title, artist, album, artwork) is read from tags and displayed. |
| AC-5 | A consent dialog reminds users they must have rights to the content. |

### US-4: Offline Playback of Local Files
**As a** user, **I want to** play my imported files without internet **so that**
I can listen anywhere.

| # | Acceptance Criteria |
|---|---|
| AC-1 | Local files play using the native audio engine (ExoPlayer / AVPlayer). |
| AC-2 | Playback works with airplane mode enabled. |
| AC-3 | Audio focus is managed correctly (duck / pause for notifications). |

### US-5: Playlist Management
**As a** user, **I want to** organise tracks into playlists **so that** I can
curate listening sessions.

| # | Acceptance Criteria |
|---|---|
| AC-1 | User can create, rename, and delete playlists. |
| AC-2 | Playlists can contain local files and YouTube bookmarks. |
| AC-3 | YouTube bookmarks are clearly labelled "Stream only — requires internet". |
| AC-4 | Drag-to-reorder is supported. |

### US-6: Background Playback
**As a** user, **I want** audio to keep playing when I switch apps or lock the
screen.

| # | Acceptance Criteria |
|---|---|
| AC-1 | Local-file playback continues in background via a foreground service (Android) / background audio mode (iOS). |
| AC-2 | Lock-screen controls (play/pause/skip) work via MediaSession / MPNowPlayingInfoCenter. |
| AC-3 | YouTube streaming in background is only available if the user has YouTube Premium (display a notice otherwise). |

### US-7: Metadata Editing
**As a** user, **I want to** edit tags on my local files **so that** my library
is well-organised.

| # | Acceptance Criteria |
|---|---|
| AC-1 | User can edit title, artist, album, genre, track number, year. |
| AC-2 | Changes are written back to the file's ID3v2 / Vorbis tags. |
| AC-3 | Artwork can be added from camera roll. |

---

## 1.4 Legal & Compliance Notes

### YouTube Content
- **Streaming only.** All YouTube playback MUST go through the official
  IFrame Player API or YouTube Android/iOS Player APIs.
- **No audio extraction.** The app must not call `ytdl`, `yt-dlp`, or any
  equivalent tool/API to obtain raw media URLs.
- **No background playback workaround.** Background playback of YouTube
  content is a YouTube Premium feature. The app must not circumvent this
  restriction.
- **API quota.** The app must respect YouTube Data API daily quota limits
  (default 10 000 units/day) and implement caching of search results (TTL ≤
  the API's cache-control headers).
- **Branding.** YouTube logo and branding guidelines must be followed per
  [YouTube API Terms of Service §III](https://developers.google.com/youtube/terms/api-services-terms-of-service).

### User-Owned / Licensed Audio
- **Attestation.** On first import the user must acknowledge: *"I confirm I
  have the legal right to store and play this file."*
- **No redistribution.** Files are stored only in the app's private sandbox
  and are not shared or uploaded.
- **DRM detection.** If the app detects a DRM wrapper (FairPlay, Widevine,
  PlayReady) it must refuse to import and explain why.

### Privacy
- The app collects the minimum data required: local playback history (on-device
  only), YouTube search queries (sent to YouTube API via Google OAuth).
- No analytics beyond opt-in crash reporting.
- GDPR/CCPA: user can delete all data from Settings → Privacy → Delete My Data.
