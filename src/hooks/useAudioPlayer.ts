/**
 * useAudioPlayer Hook — React hook for local audio playback.
 *
 * Bridges the AudioPlayerService with React component state.
 * Handles lifecycle (mount/unmount), playback state sync,
 * and provides a simple API for components.
 *
 * COMPLIANCE: This hook manages LOCAL file playback only.
 * YouTube playback is handled by the YouTubePlayer component.
 */

import { useEffect, useState, useCallback } from 'react';
import { audioPlayer, PlaybackState, QueueTrack } from '../services/audio-player';
import { usePlayerStore } from '../store/player-store';

export function useAudioPlayer() {
  const [playbackState, setPlaybackState] = useState<PlaybackState>(
    audioPlayer.getState(),
  );
  const playerStore = usePlayerStore();

  // Subscribe to playback state changes
  useEffect(() => {
    const unsubscribe = audioPlayer.addListener((state) => {
      setPlaybackState(state);
      // Sync with global store
      if (state.currentTrack) {
        playerStore.setIsPlaying(state.isPlaying);
        playerStore.setPosition(state.positionMs);
        playerStore.setDuration(state.durationMs);
      }
    });

    return unsubscribe;
  }, []);

  // Play a local track
  const play = useCallback(async (track: QueueTrack) => {
    playerStore.setCurrentTrack({
      id: track.id,
      title: track.title,
      artist: track.artist,
      source: 'local',
      filePath: track.filePath,
      duration: track.duration,
      artworkUri: track.artworkUri,
    });
    await audioPlayer.playTrack(track);
  }, [playerStore]);

  // Play a queue starting from an index
  const playQueue = useCallback(async (tracks: QueueTrack[], startIndex = 0) => {
    await audioPlayer.setQueue(tracks, startIndex);
  }, []);

  return {
    state: playbackState,
    play,
    playQueue,
    pause: audioPlayer.pause.bind(audioPlayer),
    resume: audioPlayer.play.bind(audioPlayer),
    togglePlayPause: audioPlayer.togglePlayPause.bind(audioPlayer),
    seekTo: audioPlayer.seekTo.bind(audioPlayer),
    skipNext: audioPlayer.skipNext.bind(audioPlayer),
    skipPrevious: audioPlayer.skipPrevious.bind(audioPlayer),
    stop: audioPlayer.stop.bind(audioPlayer),
    setRepeatMode: audioPlayer.setRepeatMode.bind(audioPlayer),
    toggleShuffle: audioPlayer.toggleShuffle.bind(audioPlayer),
  };
}
