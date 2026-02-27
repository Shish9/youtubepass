/**
 * Audio Player Service — Local File Playback
 *
 * COMPLIANCE NOTES:
 * - This service handles playback of LOCAL files only (user-owned/licensed).
 * - YouTube playback is handled separately via the YouTube IFrame Player
 *   WebView component — see components/YouTubePlayer.tsx.
 * - No YouTube audio streams are played through this service.
 *
 * Uses expo-av for audio playback with support for:
 * - Play, pause, seek, skip, previous
 * - Background playback
 * - Audio focus management
 * - Playback queue
 */

import { Audio, AVPlaybackStatus } from 'expo-av';

// ── Types ────────────────────────────────────────────────────────────────────

export interface QueueTrack {
  id: string;
  title: string;
  artist: string;
  filePath: string;
  duration: number;
  artworkUri: string | null;
}

export interface PlaybackState {
  isPlaying: boolean;
  isLoaded: boolean;
  isBuffering: boolean;
  positionMs: number;
  durationMs: number;
  currentTrack: QueueTrack | null;
  queue: QueueTrack[];
  queueIndex: number;
  repeatMode: RepeatMode;
  shuffleEnabled: boolean;
}

export type RepeatMode = 'off' | 'all' | 'one';

type PlaybackListener = (state: PlaybackState) => void;

// ── Audio Player Class ───────────────────────────────────────────────────────

export class AudioPlayerService {
  private sound: Audio.Sound | null = null;
  private queue: QueueTrack[] = [];
  private queueIndex = -1;
  private repeatMode: RepeatMode = 'off';
  private shuffleEnabled = false;
  private listeners: Set<PlaybackListener> = new Set();
  private isInitialized = false;

  /**
   * Initialize audio mode for background playback.
   * Must be called once before any playback.
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    await Audio.setAudioModeAsync({
      // Allow background playback on iOS
      staysActiveInBackground: true,
      // Handle audio focus on Android (duck other audio during notifications)
      shouldDuckAndroid: true,
      // Play through the speaker (not earpiece)
      playThroughEarpieceAndroid: false,
    });

    this.isInitialized = true;
  }

  /**
   * Load and play a single track.
   */
  async playTrack(track: QueueTrack): Promise<void> {
    await this.initialize();
    await this.unloadCurrentSound();

    const { sound } = await Audio.Sound.createAsync(
      { uri: track.filePath },
      { shouldPlay: true },
      this.onPlaybackStatusUpdate.bind(this),
    );

    this.sound = sound;
    this.queueIndex = this.queue.findIndex((t) => t.id === track.id);
    if (this.queueIndex === -1) {
      // Track not in queue — add it
      this.queue = [track];
      this.queueIndex = 0;
    }

    this.notifyListeners();
  }

  /**
   * Set the playback queue and start from a given index.
   */
  async setQueue(tracks: QueueTrack[], startIndex = 0): Promise<void> {
    this.queue = [...tracks];
    this.queueIndex = startIndex;

    if (tracks.length > 0 && startIndex < tracks.length) {
      await this.playTrack(tracks[startIndex]);
    }
  }

  /**
   * Resume playback if paused.
   */
  async play(): Promise<void> {
    if (this.sound) {
      await this.sound.playAsync();
    }
  }

  /**
   * Pause playback.
   */
  async pause(): Promise<void> {
    if (this.sound) {
      await this.sound.pauseAsync();
    }
  }

  /**
   * Toggle play/pause.
   */
  async togglePlayPause(): Promise<void> {
    if (!this.sound) return;
    const status = await this.sound.getStatusAsync();
    if (status.isLoaded && status.isPlaying) {
      await this.pause();
    } else {
      await this.play();
    }
  }

  /**
   * Seek to a position in the current track.
   * @param positionMs - Position in milliseconds
   */
  async seekTo(positionMs: number): Promise<void> {
    if (this.sound) {
      await this.sound.setPositionAsync(positionMs);
    }
  }

  /**
   * Skip to the next track in the queue.
   */
  async skipNext(): Promise<void> {
    if (this.queue.length === 0) return;

    let nextIndex: number;

    if (this.shuffleEnabled) {
      nextIndex = Math.floor(Math.random() * this.queue.length);
    } else {
      nextIndex = this.queueIndex + 1;
    }

    if (nextIndex >= this.queue.length) {
      if (this.repeatMode === 'all') {
        nextIndex = 0;
      } else {
        // End of queue, no repeat
        await this.stop();
        return;
      }
    }

    this.queueIndex = nextIndex;
    await this.playTrack(this.queue[nextIndex]);
  }

  /**
   * Go to the previous track, or restart current track if >3s in.
   */
  async skipPrevious(): Promise<void> {
    if (this.queue.length === 0) return;

    // If more than 3 seconds in, restart current track
    if (this.sound) {
      const status = await this.sound.getStatusAsync();
      if (status.isLoaded && status.positionMillis > 3000) {
        await this.seekTo(0);
        return;
      }
    }

    let prevIndex = this.queueIndex - 1;
    if (prevIndex < 0) {
      if (this.repeatMode === 'all') {
        prevIndex = this.queue.length - 1;
      } else {
        prevIndex = 0;
      }
    }

    this.queueIndex = prevIndex;
    await this.playTrack(this.queue[prevIndex]);
  }

  /**
   * Stop playback and unload.
   */
  async stop(): Promise<void> {
    await this.unloadCurrentSound();
    this.notifyListeners();
  }

  /**
   * Set repeat mode.
   */
  setRepeatMode(mode: RepeatMode): void {
    this.repeatMode = mode;
    this.notifyListeners();
  }

  /**
   * Toggle shuffle.
   */
  toggleShuffle(): void {
    this.shuffleEnabled = !this.shuffleEnabled;
    this.notifyListeners();
  }

  /**
   * Subscribe to playback state changes.
   */
  addListener(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Get current playback state snapshot.
   */
  getState(): PlaybackState {
    return {
      isPlaying: false,
      isLoaded: this.sound !== null,
      isBuffering: false,
      positionMs: 0,
      durationMs: 0,
      currentTrack: this.queueIndex >= 0 ? this.queue[this.queueIndex] ?? null : null,
      queue: this.queue,
      queueIndex: this.queueIndex,
      repeatMode: this.repeatMode,
      shuffleEnabled: this.shuffleEnabled,
    };
  }

  // ── Internal ─────────────────────────────────────────────────────────────

  private onPlaybackStatusUpdate(status: AVPlaybackStatus): void {
    if (!status.isLoaded) return;

    // Auto-advance when track finishes
    if (status.didJustFinish) {
      if (this.repeatMode === 'one') {
        this.seekTo(0).then(() => this.play());
      } else {
        this.skipNext();
      }
      return;
    }

    this.notifyListeners();
  }

  private async unloadCurrentSound(): Promise<void> {
    if (this.sound) {
      await this.sound.unloadAsync();
      this.sound = null;
    }
  }

  private notifyListeners(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}

// ── Singleton Export ─────────────────────────────────────────────────────────

export const audioPlayer = new AudioPlayerService();
