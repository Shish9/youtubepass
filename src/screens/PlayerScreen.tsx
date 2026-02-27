/**
 * Player Screen — Full-screen playback UI.
 *
 * Handles both local file playback (expo-av) and YouTube streaming
 * (IFrame Player in WebView). Source type is determined by the
 * current track's `source` field.
 *
 * COMPLIANCE:
 * - YouTube content is played ONLY through the official YouTube player.
 * - The YouTube player WebView is visible (per YouTube ToS).
 * - No audio extraction or caching of YouTube content.
 */

import React, { useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { YouTubePlayer, YouTubePlayerRef, YouTubePlayerState } from '../components/YouTubePlayer';
import { audioPlayer } from '../services/audio-player';
import { usePlayerStore } from '../store/player-store';

export function PlayerScreen() {
  const youtubeRef = useRef<YouTubePlayerRef>(null);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  const isYouTube = currentTrack?.source === 'youtube';

  // Toggle play/pause
  const handlePlayPause = useCallback(async () => {
    if (isYouTube) {
      if (isPlaying) {
        youtubeRef.current?.pause();
      } else {
        youtubeRef.current?.play();
      }
    } else {
      await audioPlayer.togglePlayPause();
    }
  }, [isYouTube, isPlaying]);

  // Skip next
  const handleSkipNext = useCallback(async () => {
    if (!isYouTube) {
      await audioPlayer.skipNext();
    }
    // YouTube queue management would go here
  }, [isYouTube]);

  // Skip previous
  const handleSkipPrevious = useCallback(async () => {
    if (!isYouTube) {
      await audioPlayer.skipPrevious();
    }
  }, [isYouTube]);

  // YouTube state change handler
  const handleYouTubeStateChange = useCallback((state: YouTubePlayerState) => {
    setIsPlaying(state === YouTubePlayerState.PLAYING);
  }, [setIsPlaying]);

  // Format time from milliseconds
  const formatTime = (ms: number): string => {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  if (!currentTrack) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No track selected</Text>
        <Text style={styles.emptySubtext}>
          Search YouTube or import local files to start listening.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Artwork or YouTube Player */}
      <View style={styles.mediaContainer}>
        {isYouTube ? (
          <>
            {/* COMPLIANCE: Official YouTube player, visible as required by ToS */}
            <YouTubePlayer
              ref={youtubeRef}
              initialVideoId={currentTrack.videoId}
              onStateChange={handleYouTubeStateChange}
              onError={(code) => console.warn('YouTube error:', code)}
              minHeight={200}
            />
          </>
        ) : (
          <View style={styles.artworkContainer}>
            {currentTrack.artworkUri ? (
              <Image
                source={{ uri: currentTrack.artworkUri }}
                style={styles.artwork}
              />
            ) : (
              <View style={styles.artworkPlaceholder}>
                <Text style={styles.artworkPlaceholderText}>{'♪'}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Track Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {currentTrack.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {currentTrack.artist}
        </Text>
        <Text style={styles.sourceBadge}>
          {isYouTube ? 'YouTube (streaming)' : 'Local file'}
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Text style={styles.timeText}>{formatTime(positionMs)}</Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: durationMs > 0
                  ? `${(positionMs / durationMs) * 100}%`
                  : '0%',
              },
            ]}
          />
        </View>
        <Text style={styles.timeText}>{formatTime(durationMs)}</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          onPress={handleSkipPrevious}
          style={styles.controlButton}
          accessibilityLabel="Previous track"
        >
          <Text style={styles.controlIcon}>{'⏮'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handlePlayPause}
          style={styles.playButton}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          <Text style={styles.playIcon}>{isPlaying ? '❚❚' : '▶'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSkipNext}
          style={styles.controlButton}
          accessibilityLabel="Next track"
        >
          <Text style={styles.controlIcon}>{'⏭'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 20 },
  emptyContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  emptyText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  emptySubtext: { color: '#999', fontSize: 14, marginTop: 8, textAlign: 'center' },
  mediaContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  artworkContainer: { width: 280, height: 280 },
  artwork: { width: 280, height: 280, borderRadius: 12 },
  artworkPlaceholder: {
    width: 280, height: 280, borderRadius: 12, backgroundColor: '#2a2a4e',
    justifyContent: 'center', alignItems: 'center',
  },
  artworkPlaceholderText: { fontSize: 80, color: '#555' },
  infoContainer: { alignItems: 'center', marginVertical: 20 },
  trackTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  trackArtist: { color: '#aaa', fontSize: 16, marginTop: 4 },
  sourceBadge: { color: '#0088ff', fontSize: 12, marginTop: 8, fontWeight: '500' },
  progressContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  progressBar: {
    flex: 1, height: 4, backgroundColor: '#333', borderRadius: 2, marginHorizontal: 8,
  },
  progressFill: { height: 4, backgroundColor: '#0088ff', borderRadius: 2 },
  timeText: { color: '#888', fontSize: 12, width: 40, textAlign: 'center' },
  controls: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    marginVertical: 20, gap: 30,
  },
  controlButton: { padding: 12 },
  controlIcon: { fontSize: 24, color: '#fff' },
  playButton: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#0088ff',
    justifyContent: 'center', alignItems: 'center',
  },
  playIcon: { fontSize: 24, color: '#fff' },
});
