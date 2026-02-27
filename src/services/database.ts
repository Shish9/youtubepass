/**
 * Database Service — SQLite Schema & Data Access Layer
 *
 * Manages local metadata storage for tracks, playlists, and YouTube bookmarks.
 * Audio files themselves are stored on the filesystem — this DB stores only
 * metadata and references.
 *
 * COMPLIANCE NOTES:
 * - YouTube bookmarks store only video IDs and metadata (title, channel,
 *   thumbnail URL). No YouTube media content is stored.
 * - Local track records reference files the user has imported with consent.
 */

import * as SQLite from 'expo-sqlite';

// ── Types ────────────────────────────────────────────────────────────────────

export interface TrackRow {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  filePath: string;
  fileSize: number;
  format: string;
  importedAt: string;
  artworkUri: string | null;
  lastPlayedAt: string | null;
  playCount: number;
}

export interface PlaylistRow {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlaylistTrackRow {
  playlistId: string;
  trackId: string;
  position: number;
  trackType: 'local' | 'youtube'; // local file or YouTube bookmark
}

export interface YouTubeBookmarkRow {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  addedAt: string;
}

// ── Database Initialization ──────────────────────────────────────────────────

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Open (or create) the database and run migrations.
 */
export async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('legalplay.db');

  await db.execAsync(`
    -- Local tracks (user-imported files)
    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      artist TEXT NOT NULL DEFAULT 'Unknown Artist',
      album TEXT NOT NULL DEFAULT 'Unknown Album',
      duration REAL NOT NULL DEFAULT 0,
      filePath TEXT NOT NULL UNIQUE,
      fileSize INTEGER NOT NULL DEFAULT 0,
      format TEXT NOT NULL,
      importedAt TEXT NOT NULL,
      artworkUri TEXT,
      lastPlayedAt TEXT,
      playCount INTEGER NOT NULL DEFAULT 0
    );

    -- Playlists
    CREATE TABLE IF NOT EXISTS playlists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    -- Playlist tracks (join table, supports both local and YouTube items)
    CREATE TABLE IF NOT EXISTS playlist_tracks (
      playlistId TEXT NOT NULL,
      trackId TEXT NOT NULL,
      position INTEGER NOT NULL,
      trackType TEXT NOT NULL CHECK(trackType IN ('local', 'youtube')),
      PRIMARY KEY (playlistId, trackId),
      FOREIGN KEY (playlistId) REFERENCES playlists(id) ON DELETE CASCADE
    );

    -- YouTube bookmarks (metadata only — NO media content stored)
    -- COMPLIANCE: These are references for streaming via the IFrame API.
    CREATE TABLE IF NOT EXISTS youtube_bookmarks (
      videoId TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      channelTitle TEXT NOT NULL,
      thumbnailUrl TEXT NOT NULL,
      addedAt TEXT NOT NULL
    );

    -- User settings (key-value)
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist);
    CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album);
    CREATE INDEX IF NOT EXISTS idx_tracks_importedAt ON tracks(importedAt);
    CREATE INDEX IF NOT EXISTS idx_playlist_tracks_position ON playlist_tracks(playlistId, position);
  `);

  return db;
}

// ── Track Operations ─────────────────────────────────────────────────────────

export async function insertTrack(track: TrackRow): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync(
    `INSERT INTO tracks (id, title, artist, album, duration, filePath, fileSize, format, importedAt, artworkUri, playCount)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [track.id, track.title, track.artist, track.album, track.duration,
     track.filePath, track.fileSize, track.format, track.importedAt, track.artworkUri],
  );
}

export async function getAllTracks(): Promise<TrackRow[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<TrackRow>(
    'SELECT * FROM tracks ORDER BY importedAt DESC',
  );
}

export async function getTrackById(id: string): Promise<TrackRow | null> {
  const database = await initializeDatabase();
  return database.getFirstAsync<TrackRow>(
    'SELECT * FROM tracks WHERE id = ?',
    [id],
  );
}

export async function deleteTrack(id: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync('DELETE FROM tracks WHERE id = ?', [id]);
  // Also remove from all playlists
  await database.runAsync(
    "DELETE FROM playlist_tracks WHERE trackId = ? AND trackType = 'local'",
    [id],
  );
}

export async function updateTrackMetadata(
  id: string,
  updates: Partial<Pick<TrackRow, 'title' | 'artist' | 'album' | 'artworkUri'>>,
): Promise<void> {
  const database = await initializeDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) return;

  values.push(id);
  await database.runAsync(
    `UPDATE tracks SET ${fields.join(', ')} WHERE id = ?`,
    values,
  );
}

export async function recordPlayback(trackId: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync(
    `UPDATE tracks SET lastPlayedAt = ?, playCount = playCount + 1 WHERE id = ?`,
    [new Date().toISOString(), trackId],
  );
}

// ── Playlist Operations ──────────────────────────────────────────────────────

export async function createPlaylist(name: string): Promise<string> {
  const database = await initializeDatabase();
  const id = `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  await database.runAsync(
    'INSERT INTO playlists (id, name, createdAt, updatedAt) VALUES (?, ?, ?, ?)',
    [id, name, now, now],
  );
  return id;
}

export async function getAllPlaylists(): Promise<PlaylistRow[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<PlaylistRow>(
    'SELECT * FROM playlists ORDER BY updatedAt DESC',
  );
}

export async function deletePlaylist(id: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync('DELETE FROM playlists WHERE id = ?', [id]);
  // CASCADE will handle playlist_tracks
}

export async function addTrackToPlaylist(
  playlistId: string,
  trackId: string,
  trackType: 'local' | 'youtube',
): Promise<void> {
  const database = await initializeDatabase();

  // Get next position
  const result = await database.getFirstAsync<{ maxPos: number | null }>(
    'SELECT MAX(position) as maxPos FROM playlist_tracks WHERE playlistId = ?',
    [playlistId],
  );
  const nextPosition = (result?.maxPos ?? -1) + 1;

  await database.runAsync(
    'INSERT OR IGNORE INTO playlist_tracks (playlistId, trackId, position, trackType) VALUES (?, ?, ?, ?)',
    [playlistId, trackId, nextPosition, trackType],
  );

  // Update playlist timestamp
  await database.runAsync(
    'UPDATE playlists SET updatedAt = ? WHERE id = ?',
    [new Date().toISOString(), playlistId],
  );
}

// ── YouTube Bookmark Operations ──────────────────────────────────────────────

/**
 * Save a YouTube video as a bookmark (for streaming later).
 * COMPLIANCE: Only metadata is stored. No media content.
 */
export async function saveYouTubeBookmark(
  bookmark: YouTubeBookmarkRow,
): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO youtube_bookmarks (videoId, title, channelTitle, thumbnailUrl, addedAt)
     VALUES (?, ?, ?, ?, ?)`,
    [bookmark.videoId, bookmark.title, bookmark.channelTitle,
     bookmark.thumbnailUrl, bookmark.addedAt],
  );
}

export async function getAllYouTubeBookmarks(): Promise<YouTubeBookmarkRow[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<YouTubeBookmarkRow>(
    'SELECT * FROM youtube_bookmarks ORDER BY addedAt DESC',
  );
}

export async function deleteYouTubeBookmark(videoId: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync(
    'DELETE FROM youtube_bookmarks WHERE videoId = ?',
    [videoId],
  );
}
