# 7. Deployment & Monetization

## 7.1 App Store Compliance

### Google Play Store

- **Content policy**: The app does not facilitate downloading copyrighted
  content. All YouTube playback is through the official embed API. Include
  this in the app description and review notes.
- **Permissions**: Request only necessary permissions (file access for import,
  internet, foreground service for background playback).
- **Data safety form**: Declare that the app:
  - Does not collect personal data beyond email (for Google Sign-In).
  - Does not share data with third parties.
  - Provides data deletion mechanism.
- **Target API level**: Target the latest stable Android SDK (API 35+).
- **Review notes**: Explain the dual-mode design (YouTube streaming + local
  files) and compliance measures.

### Apple App Store

- **Guideline 5.2.3 (Audio/Video)**: Ensure YouTube playback complies with
  YouTube's ToS. Include YouTube API Terms compliance documentation.
- **Guideline 4.2 (Minimum Functionality)**: The app provides genuine value
  beyond just wrapping a website — it includes local file management,
  playlists, metadata editing, and background playback.
- **Background audio**: Declare `UIBackgroundModes: audio` and ensure it's
  genuinely used for audio playback.
- **App Privacy labels**: Declare data types collected (email, usage data if
  crash reporting enabled).
- **Review notes**: Similar to Play Store — emphasize compliance.

### EAS Build & Submit (Expo)

```bash
# Build for both platforms
eas build --platform all --profile production

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

---

## 7.2 Monetization Options

All monetization respects copyright and user rights:

### Freemium Model (Recommended)

**Free tier:**
- YouTube search & streaming (ad-supported by YouTube's own ads).
- Import up to 50 local files.
- Create up to 5 playlists.
- Basic playback controls.

**Premium tier ($2.99/month or $24.99/year):**
- Unlimited local file imports.
- Unlimited playlists.
- Equalizer and audio effects.
- Sleep timer and alarm.
- Cloud sync across devices (requires backend).
- Priority support.
- No in-app ads (our own ads, not YouTube's).

### Implementation

```typescript
// Revenue Cat or expo-in-app-purchases for subscription management
import Purchases from 'react-native-purchases';

// Check entitlement
const isSubscribed = async (): Promise<boolean> => {
  const customerInfo = await Purchases.getCustomerInfo();
  return customerInfo.entitlements.active['premium'] !== undefined;
};
```

### Alternative Monetization Ideas

1. **One-time purchase** ($4.99): Unlock all features forever.
2. **Tip jar**: Let users tip to support development.
3. **Licensed catalog integration**: Partner with services like Jamendo,
   Free Music Archive, or Epidemic Sound to offer licensed music within the
   app (revenue share model).
4. **Affiliate links**: Link to legitimate music stores (Bandcamp, iTunes)
   when users search for music — earn affiliate commission.

### What NOT to Monetize

- **Never** charge for YouTube features beyond what YouTube allows.
- **Never** offer "ad-free YouTube" — that's YouTube Premium's value prop.
- **Never** sell user data or listening habits.
- **Never** offer "download YouTube audio" as a paid feature — this is illegal.

---

## 7.3 CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --coverage
      - uses: codecov/codecov-action@v4

  build-preview:
    needs: lint-and-test
    runs-on: ubuntu-latest
    if: github.event_name == 'pull_request'
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: npm ci
      - run: eas build --platform all --profile preview --non-interactive
```
