# 8. Checklist & Roadmap

## 8.1 MVP Scope

The minimum viable product includes:

### Must Have (MVP — v1.0)
- [ ] YouTube search via Data API v3
- [ ] YouTube streaming via IFrame Player API in WebView
- [ ] Local audio file import (mp3, m4a, flac, wav, ogg, aac)
- [ ] DRM detection and rejection on import
- [ ] Content rights consent dialog
- [ ] Offline playback of local files
- [ ] Basic playlist management (create, edit, delete, reorder)
- [ ] Background playback for local files
- [ ] Lock screen / notification controls
- [ ] Now Playing screen with seek, play/pause, skip
- [ ] Mini player (persistent bottom bar)
- [ ] Google Sign-In (OAuth 2.0)
- [ ] Settings screen (storage, privacy, legal)
- [ ] First-launch terms agreement
- [ ] Storage usage tracking and cleanup

### Should Have (v1.1)
- [ ] Metadata editing (ID3 tags)
- [ ] Search history and suggestions
- [ ] Playlist artwork
- [ ] Sort and filter in Library
- [ ] Dark mode
- [ ] Storage cleanup recommendations

### Nice to Have (v1.2+)
- [ ] Equalizer / audio effects
- [ ] Sleep timer
- [ ] Crossfade between tracks
- [ ] CarPlay / Android Auto integration
- [ ] Home screen widgets
- [ ] Cloud sync (requires backend)
- [ ] Multi-device support
- [ ] Purchased music import wizard (iTunes, Bandcamp, Amazon)
- [ ] Licensed catalog integration (Jamendo, FMA)
- [ ] In-app subscription (Premium tier)

---

## 8.2 Prioritized Roadmap

```
Phase 1: Foundation (Weeks 1–3)
├── Project scaffold (Expo + TypeScript)
├── Navigation structure (React Navigation)
├── State management setup (Zustand)
├── SQLite schema and data access layer
├── Google OAuth integration
└── Basic UI shell (tab bar, screens)

Phase 2: YouTube Integration (Weeks 4–5)
├── YouTube Data API search service
├── YouTube IFrame Player WebView component
├── Search screen with results list
├── Player screen with YouTube playback
├── YouTube bookmark saving to playlists
└── API quota monitoring

Phase 3: Local Files (Weeks 6–7)
├── File import flow (picker → consent → copy → index)
├── DRM detection utility
├── Library screen with file listing
├── Local file playback (expo-av)
├── Metadata reading
└── Storage tracking

Phase 4: Playlists & Playback (Weeks 8–9)
├── Playlist CRUD operations
├── Playlist detail screen with drag-to-reorder
├── Play queue management
├── Background playback service
├── Lock screen controls (MediaSession)
├── Mini player component
└── Audio focus handling

Phase 5: Polish & Compliance (Weeks 10–11)
├── Settings screen (all options)
├── First-launch agreement flow
├── Privacy controls (data export, delete)
├── Accessibility audit and fixes
├── Error handling and edge cases
├── Performance optimization
└── Storage cleanup UI

Phase 6: Testing & Launch (Weeks 12–13)
├── Unit tests (80%+ coverage target)
├── Integration tests (API, playback, import)
├── E2E tests (Detox or Maestro)
├── App store asset preparation
├── Beta testing (TestFlight + Internal track)
├── App store submission
└── Launch monitoring
```

---

## 8.3 Next Deliverables

After this specification is approved, the following should be generated:

1. **Full Expo project scaffold** — `npx create-expo-app` with TypeScript,
   all dependencies installed, folder structure in place.
2. **SQLite schema migration** — complete `tracks`, `playlists`,
   `playlist_tracks`, `youtube_bookmarks`, `settings` tables.
3. **YouTube search service** — complete implementation with caching, error
   handling, quota tracking.
4. **YouTube player WebView component** — full bridge with React Native,
   all player controls.
5. **File import service** — document picker, DRM check, copy, metadata
   extraction, SQLite insert.
6. **Local playback service** — expo-av wrapper with queue, background mode,
   audio focus.
7. **Navigation and screen shells** — React Navigation tab + stack navigators,
   all screens with placeholder content.
8. **State management** — Zustand stores for player, library, playlists,
   auth, settings.
9. **Test suite** — Jest unit tests, mock services, test utilities.
10. **CI configuration** — GitHub Actions workflow for lint, typecheck, test,
    build.

---

## 8.4 Clarifying Questions

Before proceeding with implementation, please confirm:

1. **Target platforms**: iOS + Android? Web as well?
2. **Preferred framework**: React Native/Expo (recommended), Flutter, or
   native?
3. **Backend needed?** Cloud sync/multi-device, or local-only for MVP?
4. **Music catalog**: User-owned files only, or integrate a licensed catalog
   (Jamendo, etc.)?
5. **Monetization**: Free, freemium, or paid? Subscriptions?
6. **User base**: Expected scale (affects architecture decisions)?
7. **Design system**: Use an existing library (e.g., React Native Paper,
   NativeBase) or custom?
8. **Testing priority**: Which testing frameworks/approaches preferred?
