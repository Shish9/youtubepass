/**
 * Environment Configuration Example
 *
 * Copy this file to env.ts and fill in your values.
 * NEVER commit env.ts — it should be in .gitignore.
 *
 * For production, use environment variables or a secrets manager.
 */

export const ENV = {
  /**
   * YouTube Data API v3 key.
   * Obtain from: https://console.cloud.google.com/apis/credentials
   * Enable: YouTube Data API v3
   */
  YOUTUBE_API_KEY: 'YOUR_YOUTUBE_API_KEY_HERE',

  /**
   * Google OAuth 2.0 Client ID (for Google Sign-In).
   * Create at: https://console.cloud.google.com/apis/credentials
   * Type: iOS / Android / Web depending on platform.
   */
  GOOGLE_CLIENT_ID: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',

  /**
   * Optional: Backend API base URL (for playlist sync, cloud storage).
   * Leave empty if running in local-only mode.
   */
  API_BASE_URL: '',

  /**
   * Maximum offline storage in bytes (default: 2 GB).
   */
  MAX_STORAGE_BYTES: 2 * 1024 * 1024 * 1024,
};
