/**
 * Player Store Tests
 *
 * Validates Zustand store behavior for playback state management.
 */

import { usePlayerStore } from '../store/player-store';

describe('playerStore', () => {
  beforeEach(() => {
    // Reset store between tests
    usePlayerStore.setState({
      currentTrack: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      queue: [],
      queueIndex: -1,
      repeatMode: 'off',
      shuffleEnabled: false,
      isMiniPlayerVisible: false,
    });
  });

  it('should set current track and show mini player', () => {
    const track = {
      id: 'test-1',
      title: 'Test Song',
      artist: 'Test Artist',
      source: 'local' as const,
      filePath: '/path/to/file.mp3',
      duration: 180,
    };

    usePlayerStore.getState().setCurrentTrack(track);

    const state = usePlayerStore.getState();
    expect(state.currentTrack).toEqual(track);
    expect(state.isMiniPlayerVisible).toBe(true);
  });

  it('should toggle repeat mode through off → all → one → off', () => {
    const { toggleRepeat } = usePlayerStore.getState();

    expect(usePlayerStore.getState().repeatMode).toBe('off');

    toggleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('all');

    toggleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('one');

    toggleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('off');
  });

  it('should toggle shuffle', () => {
    const { toggleShuffle } = usePlayerStore.getState();

    expect(usePlayerStore.getState().shuffleEnabled).toBe(false);
    toggleShuffle();
    expect(usePlayerStore.getState().shuffleEnabled).toBe(true);
    toggleShuffle();
    expect(usePlayerStore.getState().shuffleEnabled).toBe(false);
  });

  it('should clear player state', () => {
    const store = usePlayerStore.getState();
    store.setCurrentTrack({
      id: '1', title: 'T', artist: 'A', source: 'local', duration: 60,
    });
    store.setIsPlaying(true);
    store.setPosition(30000);
    store.setDuration(60000);

    store.clearPlayer();

    const cleared = usePlayerStore.getState();
    expect(cleared.currentTrack).toBeNull();
    expect(cleared.isPlaying).toBe(false);
    expect(cleared.positionMs).toBe(0);
    expect(cleared.durationMs).toBe(0);
    expect(cleared.isMiniPlayerVisible).toBe(false);
  });

  it('should set queue and index', () => {
    const tracks = [
      { id: '1', title: 'A', artist: 'X', source: 'local' as const, duration: 60 },
      { id: '2', title: 'B', artist: 'Y', source: 'local' as const, duration: 120 },
    ];

    usePlayerStore.getState().setQueue(tracks, 1);

    const state = usePlayerStore.getState();
    expect(state.queue).toHaveLength(2);
    expect(state.queueIndex).toBe(1);
  });
});
