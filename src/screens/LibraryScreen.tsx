/**
 * Library Screen — Local audio file management.
 *
 * Displays imported audio files and provides import functionality.
 * All files here are user-owned/licensed content stored locally.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { pickAndImportFile, getStorageUsage } from '../services/local-file-import';
import { insertTrack, getAllTracks, deleteTrack } from '../services/database';
import { useLibraryStore, selectFilteredTracks, selectStoragePercentage } from '../store/library-store';
import { usePlayerStore } from '../store/player-store';
import type { TrackRow } from '../services/database';

export function LibraryScreen() {
  const tracks = useLibraryStore(selectFilteredTracks);
  const storagePercent = useLibraryStore(selectStoragePercentage);
  const storageUsed = useLibraryStore((s) => s.storageUsedBytes);
  const isLoading = useLibraryStore((s) => s.isLoading);
  const {
    setTracks, addTrack, removeTrack,
    setLoading, setError, setStorageUsage,
  } = useLibraryStore();
  const setCurrentTrack = usePlayerStore((s) => s.setCurrentTrack);

  // Load tracks on mount
  useEffect(() => {
    loadTracks();
  }, []);

  const loadTracks = useCallback(async () => {
    setLoading(true);
    try {
      const dbTracks = await getAllTracks();
      setTracks(dbTracks);
      const usage = await getStorageUsage();
      setStorageUsage(usage);
    } catch (err) {
      setError('Failed to load library.');
    }
  }, [setTracks, setLoading, setError, setStorageUsage]);

  // Import flow with consent dialog
  const handleImport = useCallback(async () => {
    // COMPLIANCE: Show consent dialog before importing
    Alert.alert(
      'Content Rights Confirmation',
      'By importing this file, you confirm that you own it or have a valid ' +
      'license to store and play it. LegalPlay does not support importing ' +
      'copyrighted content without authorization.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'I Confirm & Import',
          onPress: async () => {
            const result = await pickAndImportFile();
            if (result.success && result.track) {
              // Insert into database
              const trackRow: TrackRow = {
                ...result.track,
                lastPlayedAt: null,
                playCount: 0,
              };
              await insertTrack(trackRow);
              addTrack(trackRow);

              // Update storage usage
              const usage = await getStorageUsage();
              setStorageUsage(usage);
            } else if (result.error && result.error.code !== 'CANCELLED') {
              Alert.alert('Import Failed', result.error.message);
            }
          },
        },
      ],
    );
  }, [addTrack, setStorageUsage]);

  // Play a local track
  const handlePlay = useCallback((track: TrackRow) => {
    setCurrentTrack({
      id: track.id,
      title: track.title,
      artist: track.artist,
      source: 'local',
      filePath: track.filePath,
      duration: track.duration,
      artworkUri: track.artworkUri,
    });
  }, [setCurrentTrack]);

  // Delete a track
  const handleDelete = useCallback((track: TrackRow) => {
    Alert.alert(
      'Delete Track',
      `Remove "${track.title}" from your library? The file will be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteTrack(track.id);
            removeTrack(track.id);
            const usage = await getStorageUsage();
            setStorageUsage(usage);
          },
        },
      ],
    );
  }, [removeTrack, setStorageUsage]);

  const renderItem = useCallback(({ item }: { item: TrackRow }) => (
    <TouchableOpacity
      style={styles.trackItem}
      onPress={() => handlePlay(item)}
      onLongPress={() => handleDelete(item)}
      accessibilityLabel={`Play ${item.title} by ${item.artist}`}
      accessibilityHint="Tap to play, long press to delete"
    >
      <View style={styles.trackIcon}>
        <Text style={styles.trackIconText}>{'♪'}</Text>
      </View>
      <View style={styles.trackText}>
        <Text style={styles.trackTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.trackSubtitle} numberOfLines={1}>
          {item.artist} · {item.album} · {item.format}
        </Text>
      </View>
    </TouchableOpacity>
  ), [handlePlay, handleDelete]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Library</Text>
        <TouchableOpacity style={styles.importButton} onPress={handleImport}>
          <Text style={styles.importButtonText}>+ Import Files</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={tracks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No local files yet</Text>
            <Text style={styles.emptySubtitle}>
              Import audio files you own to play them offline.
            </Text>
          </View>
        }
      />

      <View style={styles.storageBar}>
        <Text style={styles.storageText}>
          Storage: {formatBytes(storageUsed)} used ({storagePercent}%)
        </Text>
        <View style={styles.storageProgress}>
          <View
            style={[
              styles.storageProgressFill,
              {
                width: `${Math.min(storagePercent, 100)}%`,
                backgroundColor: storagePercent > 80 ? '#cc0000' : '#0066cc',
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  importButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  importButtonText: { color: '#fff', fontWeight: '600' },
  trackItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  trackIcon: {
    width: 44,
    height: 44,
    borderRadius: 4,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackIconText: { fontSize: 20 },
  trackText: { flex: 1, marginLeft: 12 },
  trackTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  trackSubtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtitle: { fontSize: 14, color: '#999', marginTop: 8, textAlign: 'center', paddingHorizontal: 40 },
  storageBar: { padding: 12, backgroundColor: '#f8f8f8' },
  storageText: { fontSize: 12, color: '#666', marginBottom: 4 },
  storageProgress: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
  },
  storageProgressFill: { height: 4, borderRadius: 2 },
});
