# 2. Architecture & Tech Stack

## 2.1 Framework Decision

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **React Native + Expo** | Large ecosystem, JS/TS, OTA updates, Expo AV library | WebView YouTube player adds complexity; audio perf slightly below native | **Recommended for MVP** |
| Flutter | Fast UI, single codebase, good audio plugins | Smaller library ecosystem for native audio; YouTube player plugin less mature | Good alternative |
| Native (Swift + Kotlin) | Best audio performance, first-class media APIs | Two codebases, higher cost | Best for post-MVP if scale demands |

**Choice: React Native with Expo (SDK 52+), TypeScript.**

Rationale:
- Expo's managed workflow handles 90% of native config.
- `expo-av` for local file playback; `react-native-webview` for YouTube iframe.
- `expo-file-system` + `expo-document-picker` for import.
- OTA updates via EAS Update for fast iteration.

---

## 2.2 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Mobile App (Expo)                       │
│                                                              │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────┐  │
│  │  Search   │ │  Player  │ │  Library  │ │  Playlists   │  │
│  │  Screen   │ │  Screen  │ │  Screen   │ │   Screen     │  │
│  └────┬─────┘ └────┬─────┘ └─────┬─────┘ └──────┬───────┘  │
│       │             │             │               │          │
│  ┌────▼─────────────▼─────────────▼───────────────▼───────┐  │
│  │              State Management (Zustand)                 │  │
│  └────┬──────────────┬─────────────┬──────────────────────┘  │
│       │              │             │                          │
│  ┌────▼─────┐  ┌─────▼────┐  ┌────▼──────┐                  │
│  │ YouTube  │  │  Audio   │  │  Storage  │                   │
│  │ Service  │  │  Service │  │  Service  │                   │
│  │(WebView) │  │(expo-av) │  │ (SQLite)  │                   │
│  └────┬─────┘  └──────────┘  └───────────┘                   │
│       │                                                       │
└───────┼───────────────────────────────────────────────────────┘
        │ HTTPS
┌───────▼───────────────────────┐
│  YouTube Data API v3          │
│  (search, video metadata)     │
└───────────────────────────────┘

Optional backend (post-MVP):
┌───────────────────────────────┐
│  API Server (Node/Express)    │
│  • Auth (JWT + Google OAuth)  │
│  • Playlist sync              │
│  • User file storage (S3)    │
│  • Usage / quota tracking     │
└───────────────────────────────┘
```

---

## 2.3 Playback Stack

### YouTube Streaming
- **react-native-webview** hosting the YouTube IFrame Player API.
- Communication via `postMessage` / `onMessage` bridge.
- Player state (playing, paused, buffering, ended) synced to app state via
  the IFrame API's `onStateChange` callback.
- No direct access to audio/video streams — fully compliant.

### Local File Playback
- **expo-av** (`Audio.Sound`) for playback of local files.
- Supports mp3, m4a, flac, wav, ogg, aac (platform-dependent codec support).
- Fallback: `react-native-track-player` for advanced queue/notification
  support if expo-av proves insufficient.

### Background Playback
- Android: foreground service with persistent notification (via expo-av or
  react-native-track-player).
- iOS: `UIBackgroundModes: audio` in Info.plist.
- YouTube background playback: not implemented (requires YouTube Premium;
  display notice to user).

---

## 2.4 Local Storage

| Data | Store | Details |
|---|---|---|
| Track metadata | **SQLite** (via `expo-sqlite`) | title, artist, album, duration, file path, import date, artwork URI |
| Playlists | SQLite | playlist ID, name, ordered track references |
| YouTube bookmarks | SQLite | video ID, title, channel, thumbnail URL (no media cached) |
| Audio files | App private filesystem (`expo-file-system`) | Copied on import; encrypted at rest via OS-level encryption |
| Settings | AsyncStorage | Theme, EQ prefs, consent flags |

### Storage Policies
- **Max storage cap**: configurable (default 2 GB); warn at 80%.
- **Cleanup**: user can bulk-delete from Library; auto-suggest removing files
  not played in 90+ days.
- **No cloud backup of audio files** by default (respect licensing).

---

## 2.5 Authentication

| Provider | Purpose | Flow |
|---|---|---|
| **Google Sign-In (OAuth 2.0)** | YouTube Data API access | PKCE auth code flow → access token + refresh token |
| **Optional backend JWT** | Playlist sync, cloud storage | Google ID token → backend mints session JWT |

OAuth scopes:
- `https://www.googleapis.com/auth/youtube.readonly` — search, video details.
- `openid email profile` — user identity.

Tokens stored in secure storage (`expo-secure-store`).

---

## 2.6 Backend (Optional, Post-MVP)

If multi-device sync or user file cloud storage is desired:

- **Runtime**: Node.js 20 + Express (or Hono for edge).
- **Database**: PostgreSQL (users, playlists, track metadata).
- **Object storage**: S3-compatible (user-uploaded audio files with signed
  URLs, max 50 MB per file).
- **Auth middleware**: Verify Google ID tokens; issue short-lived JWTs.
- **Rate limiting**: per-user API rate limits to prevent abuse.

The backend **never** interacts with YouTube on behalf of the user beyond
proxying nothing — all YouTube API calls originate from the client with the
user's own OAuth token.
