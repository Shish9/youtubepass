/**
 * Library Store — Zustand state management for the local file library.
 *
 * Manages the collection of user-imported audio files.
 * All files in this store are local files that the user has confirmed
 * they have the right to store and play.
 */

import { create } from 'zustand';
import type { TrackRow } from '../services/database';

// ── Types ────────────────────────────────────────────────────────────────────

type SortField = 'importedAt' | 'title' | 'artist' | 'album' | 'duration';
type SortDirection = 'asc' | 'desc';

interface LibraryState {
  // Data
  tracks: TrackRow[];
  isLoading: boolean;
  error: string | null;

  // Sorting / filtering
  sortField: SortField;
  sortDirection: SortDirection;
  filterQuery: string;

  // Storage
  storageUsedBytes: number;
  storageMaxBytes: number;

  // Actions
  setTracks: (tracks: TrackRow[]) => void;
  addTrack: (track: TrackRow) => void;
  removeTrack: (id: string) => void;
  updateTrack: (id: string, updates: Partial<TrackRow>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSortField: (field: SortField) => void;
  toggleSortDirection: () => void;
  setFilterQuery: (query: string) => void;
  setStorageUsage: (bytes: number) => void;

  // Computed (getters via selectors)
}

// ── Store ────────────────────────────────────────────────────────────────────

export const useLibraryStore = create<LibraryState>((set) => ({
  tracks: [],
  isLoading: false,
  error: null,
  sortField: 'importedAt',
  sortDirection: 'desc',
  filterQuery: '',
  storageUsedBytes: 0,
  storageMaxBytes: 2 * 1024 * 1024 * 1024, // 2 GB default

  setTracks: (tracks) => set({ tracks, isLoading: false, error: null }),

  addTrack: (track) =>
    set((state) => ({ tracks: [track, ...state.tracks] })),

  removeTrack: (id) =>
    set((state) => ({
      tracks: state.tracks.filter((t) => t.id !== id),
    })),

  updateTrack: (id, updates) =>
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === id ? { ...t, ...updates } : t,
      ),
    })),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setSortField: (field) => set({ sortField: field }),
  toggleSortDirection: () =>
    set((state) => ({
      sortDirection: state.sortDirection === 'asc' ? 'desc' : 'asc',
    })),
  setFilterQuery: (query) => set({ filterQuery: query }),
  setStorageUsage: (bytes) => set({ storageUsedBytes: bytes }),
}));

// ── Selectors ────────────────────────────────────────────────────────────────

/**
 * Get filtered and sorted tracks from the library.
 */
export function selectFilteredTracks(state: LibraryState): TrackRow[] {
  let tracks = [...state.tracks];

  // Filter
  if (state.filterQuery) {
    const q = state.filterQuery.toLowerCase();
    tracks = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q),
    );
  }

  // Sort
  tracks.sort((a, b) => {
    const field = state.sortField;
    const dir = state.sortDirection === 'asc' ? 1 : -1;

    const aVal = a[field];
    const bVal = b[field];

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return aVal.localeCompare(bVal) * dir;
    }
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return (aVal - bVal) * dir;
    }
    return 0;
  });

  return tracks;
}

/**
 * Get storage usage as a percentage.
 */
export function selectStoragePercentage(state: LibraryState): number {
  if (state.storageMaxBytes === 0) return 0;
  return Math.round((state.storageUsedBytes / state.storageMaxBytes) * 100);
}
