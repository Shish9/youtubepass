# 3. API & Integration Plan

## 3.1 YouTube Data API v3

### 3.1.1 Search

**Endpoint**: `GET https://www.googleapis.com/youtube/v3/search`

```
GET /youtube/v3/search?part=snippet&type=video&videoCategoryId=10&q=lofi+hip+hop&maxResults=20&key=API_KEY
```

**Response (abridged)**:
```json
{
  "items": [
    {
      "id": { "videoId": "dQw4w9WgXcQ" },
      "snippet": {
        "title": "Lofi Hip Hop Radio",
        "channelTitle": "ChilledCow",
        "thumbnails": {
          "medium": { "url": "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg" }
        },
        "publishedAt": "2020-02-22T00:00:00Z"
      }
    }
  ],
  "pageInfo": { "totalResults": 1000000, "resultsPerPage": 20 },
  "nextPageToken": "CAUQAA"
}
```

**Quota cost**: 100 units per search request.
**Caching**: cache results in memory for 5 minutes (respect `Cache-Control`
headers).

### 3.1.2 Video Details

**Endpoint**: `GET https://www.googleapis.com/youtube/v3/videos`

```
GET /youtube/v3/videos?part=snippet,contentDetails&id=dQw4w9WgXcQ&key=API_KEY
```

Used to fetch duration, exact title, description. **Quota cost**: 1 unit per
video ID.

### 3.1.3 OAuth Flow (for authenticated requests)

1. User taps "Sign in with Google".
2. App initiates PKCE Authorization Code flow via
   `expo-auth-session` / `expo-web-browser`.
3. Redirect URI: `com.legalplay.app:/oauth2redirect`
4. Exchange code for tokens at `https://oauth2.googleapis.com/token`.
5. Store access & refresh tokens in `expo-secure-store`.
6. Attach `Authorization: Bearer <token>` to API calls.

**Scopes requested**:
```
openid
email
profile
https://www.googleapis.com/auth/youtube.readonly
```

### 3.1.4 YouTube IFrame Player API (Playback)

Playback is handled entirely in a WebView loading:

```html
<!DOCTYPE html>
<html>
<body>
  <div id="player"></div>
  <script src="https://www.youtube.com/iframe_api"></script>
  <script>
    var player;
    function onYouTubeIframeAPIReady() {
      player = new YT.Player('player', {
        height: '0',    // audio-only UI handled in React Native
        width: '100%',
        videoId: '',     // set dynamically
        playerVars: {
          autoplay: 0,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          origin: 'https://legalplay.app'
        },
        events: {
          onReady: onPlayerReady,
          onStateChange: onPlayerStateChange,
          onError: onPlayerError
        }
      });
    }

    function onPlayerReady(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'READY'
      }));
    }

    function onPlayerStateChange(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'STATE_CHANGE',
        state: event.data
      }));
    }

    function onPlayerError(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'ERROR',
        code: event.data
      }));
    }

    // Receive commands from React Native
    window.addEventListener('message', function(event) {
      var data = JSON.parse(event.data);
      switch(data.command) {
        case 'LOAD':    player.loadVideoById(data.videoId); break;
        case 'PLAY':    player.playVideo(); break;
        case 'PAUSE':   player.pauseVideo(); break;
        case 'SEEK':    player.seekTo(data.seconds, true); break;
        case 'STOP':    player.stopVideo(); break;
      }
    });
  </script>
</body>
</html>
```

**Compliance note**: The YouTube player is always rendered (even if visually
small). YouTube Terms require the video player to be present and visible — a
purely audio extraction approach is **not** permitted.

---

## 3.2 Local File Import Flow

```
┌──────────┐    ┌───────────────┐    ┌──────────┐    ┌──────────┐
│  User    │───▶│ Document      │───▶│  Copy to │───▶│  Parse   │
│  taps    │    │ Picker        │    │  app dir │    │  metadata│
│ "Import" │    │ (expo-doc-    │    │ (expo-fs)│    │ (music-  │
│          │    │  picker)      │    │          │    │  metadata)│
└──────────┘    └───────────────┘    └──────────┘    └────┬─────┘
                                                          │
                                                     ┌────▼─────┐
                                                     │  Insert  │
                                                     │  into    │
                                                     │  SQLite  │
                                                     └──────────┘
```

1. **File picker** returns a URI.
2. App checks MIME type — reject if not audio/*.
3. App checks for DRM indicators (FairPlay `.m4p`, Widevine-protected) — reject
   with explanation if detected.
4. **Consent dialog**: "I confirm I have the legal right to store and play this
   file."
5. File is copied to `FileSystem.documentDirectory + '/audio/'`.
6. Metadata is extracted (title, artist, album, duration, artwork).
7. A record is inserted into the `tracks` SQLite table.

---

## 3.3 Server Endpoints (Optional Backend)

If a backend is used for playlist sync / cloud storage:

### POST /api/auth/google
Exchange a Google ID token for a session JWT.

```json
// Request
{ "idToken": "eyJhbGci..." }

// Response 200
{ "jwt": "eyJhbGci...", "expiresIn": 3600 }

// Response 401
{ "error": "INVALID_TOKEN", "message": "Google ID token is invalid or expired." }
```

### GET /api/playlists
Fetch user's synced playlists.

```json
// Response 200
{
  "playlists": [
    {
      "id": "pl_abc123",
      "name": "Chill Vibes",
      "trackCount": 12,
      "updatedAt": "2026-01-15T10:30:00Z"
    }
  ]
}
```

### POST /api/files/upload
Upload a user-owned audio file for cloud backup.

```json
// Request: multipart/form-data
// - file: audio file (max 50 MB)
// - metadata: JSON string { "title": "...", "artist": "..." }
// - consent: "true" (user has attested rights)

// Response 201
{
  "fileId": "f_xyz789",
  "url": "https://cdn.legalplay.app/files/f_xyz789?sig=...",
  "expiresAt": "2026-01-16T10:30:00Z"
}

// Response 400
{ "error": "DRM_DETECTED", "message": "This file appears to be DRM-protected and cannot be uploaded." }

// Response 413
{ "error": "FILE_TOO_LARGE", "message": "Maximum file size is 50 MB." }
```

### Error Codes

| Code | HTTP | Meaning |
|---|---|---|
| `INVALID_TOKEN` | 401 | Auth token invalid/expired |
| `QUOTA_EXCEEDED` | 429 | Rate limit hit |
| `DRM_DETECTED` | 400 | File has DRM protection |
| `FILE_TOO_LARGE` | 413 | Exceeds 50 MB limit |
| `UNSUPPORTED_FORMAT` | 415 | Not an accepted audio format |
| `NOT_FOUND` | 404 | Resource not found |
| `SERVER_ERROR` | 500 | Internal error |
