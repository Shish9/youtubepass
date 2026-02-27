/**
 * Player Store — Zustand state management for audio playback.
 *
 * Manages the global playback state shared across screens:
 * - Current track (local or YouTube bookmark)
 * - Playback status
 * - Queue
 * - Source type (local vs YouTube streaming)
 *
 * COMPLIANCE: YouTube tracks are "stream-only" references.
 * They cannot be added to offline/download queues.
 */

import { create } from 'zustand';

// ── Types ────────────────────────────────────────────────────────────────────

export type PlaybackSource = 'local' | 'youtube';

export interface PlayerTrack {
  id: string;
  title: string;
  artist: string;
  source: PlaybackSource;
  // For local files:
  filePath?: string;
  // For YouTube (streaming only):
  videoId?: string;
  thumbnailUrl?: string;
  // Common:
  duration: number; // seconds
  artworkUri?: string | null;
}

interface PlayerState {
  // Current playback
  currentTrack: PlayerTrack | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;

  // Queue
  queue: PlayerTrack[];
  queueIndex: number;

  // Settings
  repeatMode: 'off' | 'all' | 'one';
  shuffleEnabled: boolean;

  // Mini player visibility
  isMiniPlayerVisible: boolean;

  // Actions
  setCurrentTrack: (track: PlayerTrack) => void;
  setIsPlaying: (playing: boolean) => void;
  setPosition: (ms: number) => void;
  setDuration: (ms: number) => void;
  setQueue: (tracks: PlayerTrack[], startIndex?: number) => void;
  setQueueIndex: (index: number) => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  showMiniPlayer: () => void;
  hideMiniPlayer: () => void;
  clearPlayer: () => void;
}

// ── Store ────────────────────────────────────────────────────────────────────

export const usePlayerStore = create<PlayerState>((set, get) => ({
  // Initial state
  currentTrack: null,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  queue: [],
  queueIndex: -1,
  repeatMode: 'off',
  shuffleEnabled: false,
  isMiniPlayerVisible: false,

  // Actions
  setCurrentTrack: (track) =>
    set({ currentTrack: track, isMiniPlayerVisible: true }),

  setIsPlaying: (playing) =>
    set({ isPlaying: playing }),

  setPosition: (ms) =>
    set({ positionMs: ms }),

  setDuration: (ms) =>
    set({ durationMs: ms }),

  setQueue: (tracks, startIndex = 0) =>
    set({ queue: tracks, queueIndex: startIndex }),

  setQueueIndex: (index) =>
    set({ queueIndex: index }),

  toggleRepeat: () => {
    const modes: Array<'off' | 'all' | 'one'> = ['off', 'all', 'one'];
    const current = modes.indexOf(get().repeatMode);
    set({ repeatMode: modes[(current + 1) % modes.length] });
  },

  toggleShuffle: () =>
    set((state) => ({ shuffleEnabled: !state.shuffleEnabled })),

  showMiniPlayer: () =>
    set({ isMiniPlayerVisible: true }),

  hideMiniPlayer: () =>
    set({ isMiniPlayerVisible: false }),

  clearPlayer: () =>
    set({
      currentTrack: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      queue: [],
      queueIndex: -1,
      isMiniPlayerVisible: false,
    }),
}));
