# 5. Security, Privacy & Compliance

## 5.1 Data Retention & Privacy Defaults

### On-Device Data

| Data | Retention | User Control |
|---|---|---|
| Local audio files | Until user deletes | Library → long-press → Delete |
| Track metadata (SQLite) | Until file deleted or data wipe | Settings → Delete All My Data |
| Playlists | Until user deletes | Playlists → Edit → Delete |
| YouTube search history | Session-only (in memory) | Cleared on app restart |
| OAuth tokens | Until sign-out or expiry | Settings → Sign Out |
| Crash reports | Sent if opted in; retained 90 days server-side | Settings → Privacy → Crash reporting toggle |

### Privacy Defaults (Privacy by Design)
- **No analytics** collected by default.
- **Crash reporting** is opt-in (presented during onboarding).
- **No tracking identifiers** (no IDFA/GAID collection).
- **Search queries** are sent only to the YouTube Data API — never logged by
  our backend.
- **Audio files** never leave the device unless the user explicitly uses
  cloud sync (post-MVP).

### GDPR / CCPA Compliance
- **Right to access**: Settings → Privacy → Export My Data (JSON export of
  metadata, playlists, settings).
- **Right to deletion**: Settings → Privacy → Delete All My Data (removes all
  local files, metadata, tokens, and cached data).
- **Data minimization**: We store only what's needed for playback and
  playlist management.
- **No data sales**: User data is never sold or shared with third parties.

---

## 5.2 DRM & Copyright Handling

### DRM Detection on Import

When a user imports a file, the app performs these checks:

1. **File extension check**: Reject known DRM extensions (`.m4p` = FairPlay
   DRM'd AAC).
2. **Container inspection**: Read the file header to detect DRM atoms/boxes:
   - MP4/M4A: check for `sinf` box containing `frma` + `schm` atoms
     (indicates encryption scheme — `cenc`, `cbcs`, etc.).
   - WMA: check for DRM headers in ASF container.
3. **Playback test**: Attempt to load the file with the audio engine — if
   decoding fails with a DRM-related error, catch and reject.

```typescript
// Pseudocode for DRM detection
async function checkForDRM(filePath: string): Promise<DRMCheckResult> {
  // Check file extension
  if (filePath.endsWith('.m4p') || filePath.endsWith('.wma')) {
    return { isDRM: true, reason: 'File extension indicates DRM protection' };
  }

  // Check MP4 container for encryption atoms
  const header = await readFileHeader(filePath, 4096);
  if (containsSinfBox(header)) {
    return { isDRM: true, reason: 'File contains DRM encryption metadata' };
  }

  // Try loading with audio engine
  try {
    await Audio.Sound.createAsync({ uri: filePath }, {}, null, false);
    return { isDRM: false };
  } catch (error) {
    if (isDRMError(error)) {
      return { isDRM: true, reason: 'Audio engine reports DRM protection' };
    }
    throw error; // Re-throw non-DRM errors
  }
}
```

### User-Facing DRM Rejection Message

> **Cannot import this file**
>
> This file appears to be protected by DRM (Digital Rights Management).
> LegalPlay can only play unprotected audio files that you own or have a
> license to use.
>
> **What you can do:**
> - Check if you can download a DRM-free version from the store where you
>   purchased it.
> - Many music stores (Bandcamp, iTunes Store, Amazon) offer DRM-free
>   downloads.
>
> [OK]

### YouTube Content Protection

The app enforces these invariants for YouTube content:

1. **No raw stream access**: The app never obtains direct URLs to audio/video
   streams. All playback goes through the official IFrame Player API.
2. **No caching**: No YouTube media data is written to disk. The WebView
   cache is cleared on app termination.
3. **No screen/audio recording facilitation**: The app does not provide any
   recording or capture functionality.
4. **Embedding compliance**: The YouTube player is always visible on screen
   (even if small) per the IFrame API Terms.

---

## 5.3 Terms of Service & In-App Agreement

### Terms of Service (Summary for In-App Display)

```
LEGALPLAY TERMS OF SERVICE (Summary)

By using LegalPlay, you agree to:

1. USE YOUTUBE CONTENT LEGALLY
   YouTube content is streamed through the official YouTube player.
   You may not download, record, or extract audio from YouTube
   through this app or any other means that violates YouTube's
   Terms of Service.

2. IMPORT ONLY CONTENT YOU OWN OR LICENSE
   When importing audio files, you represent and warrant that you
   own the file or have a valid license to store and play it
   privately. LegalPlay is not responsible for unauthorized use
   of copyrighted material.

3. NO REDISTRIBUTION
   Audio files stored in LegalPlay are for your personal use only.
   You may not share, distribute, or publicly perform content
   through this app.

4. RESPECT COPYRIGHT
   If you receive a takedown notice or become aware that content
   in your library infringes copyright, you must remove it
   immediately.

5. PRIVACY
   We collect minimal data. See our Privacy Policy for details.
   You can delete all your data at any time from Settings.

Full terms: https://legalplay.app/terms
```

### Content Import Consent Dialog

```
CONTENT RIGHTS CONFIRMATION

I confirm that:
☑ I own this audio file, OR
☑ I have purchased it from a legitimate source, OR
☑ I have a valid license to store and play it privately

I understand that importing copyrighted content without
authorization may violate copyright law and these Terms of
Service.

[I Confirm & Import]    [Cancel]
```

### First-Launch Agreement

```
WELCOME TO LEGALPLAY

Before you start, please review and accept our terms:

• We respect copyright. YouTube content is streaming-only.
• You can import audio files you own for offline playback.
• We never download YouTube audio — it's always streamed
  through the official player.

☐ I agree to the Terms of Service and Privacy Policy

[Get Started]
```

---

## 5.4 Security Measures

### Token Storage
- OAuth tokens stored in `expo-secure-store` (Keychain on iOS, Keystore on
  Android).
- Tokens are never logged or included in crash reports.
- Refresh tokens are rotated on each use.

### Network Security
- All API calls over HTTPS (TLS 1.2+).
- Certificate pinning for our own backend (if used).
- YouTube API calls go through Google's infrastructure (already pinned).

### File System Security
- Imported audio files stored in the app's private directory (not accessible
  to other apps without root).
- On Android 10+, scoped storage is enforced.
- On iOS, files are in the app sandbox.
- Device-level encryption (FDE/FBE) protects files at rest.

### Input Validation
- File paths are sanitized to prevent path traversal.
- Metadata strings are sanitized before display (prevent XSS in WebView).
- API responses are validated against expected schemas.
- File size limits enforced before copy (max 200 MB per file).

### WebView Security (YouTube Player)
- WebView JavaScript is limited to the YouTube IFrame API script.
- `javaScriptEnabled: true` only for the YouTube WebView.
- `allowFileAccess: false` — WebView cannot access local files.
- `domStorageEnabled: false` (unless required by YouTube player).
- CSP headers restrict loaded resources to YouTube domains.
