# 4. UX & UI Components

## 4.1 Screen Map

```
┌───────────────────────────────────────────────┐
│                   App Shell                    │
│  ┌─────────────────────────────────────────┐  │
│  │           Navigation (Tab Bar)           │  │
│  │  [Search] [Library] [Playlists] [Settings]│ │
│  └─────────────────────────────────────────┘  │
│                                               │
│  ┌─────────────────────────────────────────┐  │
│  │         Mini Player (persistent)         │  │
│  │   advancement bar ─────────────────────── │  │
│  │  [artwork] Title - Artist   [▶/❚❚] [>>]  │  │
│  └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```

---

## 4.2 Screen Wireframes

### Search Screen
```
┌──────────────────────────────────┐
│  🔍 [Search YouTube...        ]  │
│                                  │
│  ┌────┐ Lofi Hip Hop Radio      │
│  │ 🖼 │ ChilledCow · 3:42      │
│  └────┘ [Stream ▶]              │
│  ─────────────────────────────── │
│  ┌────┐ Chill Study Beats       │
│  │ 🖼 │ LofiGirl · 5:01        │
│  └────┘ [Stream ▶]              │
│  ─────────────────────────────── │
│  ┌────┐ Jazz Cafe Music         │
│  │ 🖼 │ Cafe Music BGM · 4:15  │
│  └────┘ [Stream ▶]              │
│                                  │
│  [ Load More ]                   │
│                                  │
│  ⚠ YouTube content is streamed   │
│  only. No downloads permitted.   │
└──────────────────────────────────┘
```

**Behavior**:
- Debounced search (300ms delay).
- Results show thumbnail, title, channel, duration.
- Tapping "Stream" opens the Player Screen with YouTube WebView.
- Long-press shows "Add to Playlist" (as a stream bookmark).

### Player Screen
```
┌──────────────────────────────────┐
│  [↓ Minimize]         [⋮ Menu]  │
│                                  │
│         ┌──────────────┐         │
│         │              │         │
│         │   Artwork    │         │
│         │   / Video    │         │
│         │   Player     │         │
│         │              │         │
│         └──────────────┘         │
│                                  │
│  Track Title                     │
│  Artist Name                     │
│                                  │
│   advancement bar                 │
│  0:42 ━━━━━━━━━●━━━━━━━ 3:42    │
│                                  │
│     [⏮]   [▶ / ❚❚]   [⏭]      │
│                                  │
│  [🔀 Shuffle] [🔁 Repeat]       │
│                                  │
│  Source: YouTube (streaming) 🌐  │
│  — or —                          │
│  Source: Local file 📁           │
└──────────────────────────────────┘
```

**Behavior**:
- For YouTube: a small WebView renders the official player (required by ToS).
  Native controls map to IFrame API commands.
- For local files: artwork displayed, `expo-av` controls playback.
- Source badge clearly indicates streaming vs local.
- Swipe down to minimize to Mini Player.

### Library Screen
```
┌──────────────────────────────────┐
│  My Library                      │
│  [+ Import Files]                │
│                                  │
│  Sort: [Recent ▾] Filter: [All] │
│                                  │
│  ┌────┐ Song Title One          │
│  │ 🖼 │ Artist · Album · 3:21  │
│  └────┘                         │
│  ─────────────────────────────── │
│  ┌────┐ Song Title Two          │
│  │ 🖼 │ Artist · Album · 4:05  │
│  └────┘                         │
│  ─────────────────────────────── │
│                                  │
│  Storage: 245 MB / 2 GB used     │
│                                  │
│  [Manage Storage →]              │
└──────────────────────────────────┘
```

**Behavior**:
- "Import Files" opens document picker → consent dialog → import.
- Sort by: recent, title, artist, album, duration.
- Filter by: format, artist, album.
- Long-press: edit metadata, delete, add to playlist.
- Storage indicator with link to cleanup screen.

### Playlists Screen
```
┌──────────────────────────────────┐
│  Playlists                       │
│  [+ New Playlist]                │
│                                  │
│  ┌─────────────────────────────┐ │
│  │ 🎵 Chill Vibes    12 tracks │ │
│  │    3 local · 9 stream       │ │
│  └─────────────────────────────┘ │
│  ┌─────────────────────────────┐ │
│  │ 🎵 Workout Mix     8 tracks │ │
│  │    8 local · 0 stream       │ │
│  └─────────────────────────────┘ │
│                                  │
│  Stream items need internet to   │
│  play. Local items work offline. │
└──────────────────────────────────┘
```

### Settings Screen
```
┌──────────────────────────────────┐
│  Settings                        │
│                                  │
│  Account                         │
│  ├ Google Account: user@gmail    │
│  └ [Sign Out]                    │
│                                  │
│  Playback                        │
│  ├ Background playback    [ON]   │
│  ├ Crossfade              [OFF]  │
│  └ Equalizer              [→]    │
│                                  │
│  Storage                         │
│  ├ Max offline storage   [2 GB]  │
│  ├ Used: 245 MB                  │
│  └ [Clear All Local Files]       │
│                                  │
│  Privacy                         │
│  ├ Crash reporting        [ON]   │
│  └ [Delete All My Data]          │
│                                  │
│  Legal                           │
│  ├ [Terms of Service]            │
│  ├ [Privacy Policy]              │
│  └ [Open Source Licenses]        │
│                                  │
│  App Version 1.0.0               │
└──────────────────────────────────┘
```

---

## 4.3 Accessibility

- All interactive elements have `accessibilityLabel` and `accessibilityHint`.
- Minimum touch target: 44×44 pts.
- Color contrast ratio ≥ 4.5:1 (WCAG AA).
- Screen reader announces: track title, artist, playback state, source type.
- Seek bar is controllable via VoiceOver/TalkBack gestures.
- Reduce motion: disable animations when system preference is set.

---

## 4.4 Background Playback Behavior

| Source | Background Audio | Lock Screen Controls | Notification |
|---|---|---|---|
| Local file | Yes | Yes (MediaSession) | Persistent playback notification |
| YouTube stream | Only with YouTube Premium | Limited (YouTube controls) | YouTube's own notification |

---

## 4.5 Permission Prompts

### Storage Access (first import)
> **LegalPlay needs access to your files**
>
> To import audio files you own, we need permission to read files from your
> device. Files are copied to private app storage and never shared.
>
> [Allow] [Deny]

### Background Audio (iOS)
> **Continue playing in background?**
>
> LegalPlay can keep playing your local music when you switch apps or lock
> your screen.
>
> [Enable] [Not Now]

### Content Rights Attestation (each import)
> **Content rights confirmation**
>
> By importing this file, you confirm that you own it or have a valid license
> to store and play it. LegalPlay does not support importing copyrighted
> content without authorization.
>
> [I Confirm] [Cancel]
