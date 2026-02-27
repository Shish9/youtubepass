/**
 * Playlists Screen — Create and manage playlists.
 *
 * Playlists can contain:
 * - Local files (playable offline)
 * - YouTube bookmarks (stream-only, requires internet)
 *
 * COMPLIANCE: YouTube bookmarks are metadata-only references.
 * Actual playback always goes through the official YouTube player.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  StyleSheet,
} from 'react-native';
import { getAllPlaylists, createPlaylist, deletePlaylist } from '../services/database';
import type { PlaylistRow } from '../services/database';

export function PlaylistsScreen() {
  const [playlists, setPlaylists] = useState<PlaylistRow[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    loadPlaylists();
  }, []);

  const loadPlaylists = useCallback(async () => {
    const data = await getAllPlaylists();
    setPlaylists(data);
  }, []);

  const handleCreate = useCallback(async () => {
    if (!newName.trim()) return;
    await createPlaylist(newName.trim());
    setNewName('');
    setIsCreating(false);
    await loadPlaylists();
  }, [newName, loadPlaylists]);

  const handleDelete = useCallback((playlist: PlaylistRow) => {
    Alert.alert(
      'Delete Playlist',
      `Delete "${playlist.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deletePlaylist(playlist.id);
            await loadPlaylists();
          },
        },
      ],
    );
  }, [loadPlaylists]);

  const renderItem = useCallback(({ item }: { item: PlaylistRow }) => (
    <TouchableOpacity
      style={styles.playlistItem}
      onLongPress={() => handleDelete(item)}
      accessibilityLabel={`Playlist: ${item.name}`}
    >
      <View style={styles.playlistIcon}>
        <Text style={styles.playlistIconText}>{'🎵'}</Text>
      </View>
      <View style={styles.playlistText}>
        <Text style={styles.playlistName}>{item.name}</Text>
        <Text style={styles.playlistMeta}>
          Updated {new Date(item.updatedAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  ), [handleDelete]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Playlists</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setIsCreating(true)}
        >
          <Text style={styles.createButtonText}>+ New Playlist</Text>
        </TouchableOpacity>
      </View>

      {isCreating && (
        <View style={styles.createForm}>
          <TextInput
            style={styles.nameInput}
            placeholder="Playlist name"
            value={newName}
            onChangeText={setNewName}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleCreate}
          />
          <TouchableOpacity style={styles.saveButton} onPress={handleCreate}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsCreating(false)}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={playlists}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No playlists yet</Text>
            <Text style={styles.emptySubtitle}>
              Create a playlist to organize your music.
            </Text>
          </View>
        }
      />

      <Text style={styles.notice}>
        Stream items need internet. Local items work offline.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e0e0e0',
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  createButton: {
    backgroundColor: '#0066cc', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8,
  },
  createButtonText: { color: '#fff', fontWeight: '600' },
  createForm: {
    flexDirection: 'row', padding: 12, alignItems: 'center', gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e0e0e0',
  },
  nameInput: {
    flex: 1, padding: 8, backgroundColor: '#f0f0f0', borderRadius: 6, fontSize: 16,
  },
  saveButton: { backgroundColor: '#0066cc', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  saveButtonText: { color: '#fff', fontWeight: '600' },
  cancelText: { color: '#999', paddingHorizontal: 8 },
  playlistItem: {
    flexDirection: 'row', padding: 16, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0', alignItems: 'center',
  },
  playlistIcon: {
    width: 48, height: 48, borderRadius: 8, backgroundColor: '#f0f0f0',
    justifyContent: 'center', alignItems: 'center',
  },
  playlistIconText: { fontSize: 24 },
  playlistText: { flex: 1, marginLeft: 12 },
  playlistName: { fontSize: 16, fontWeight: '600' },
  playlistMeta: { fontSize: 12, color: '#999', marginTop: 2 },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtitle: { fontSize: 14, color: '#999', marginTop: 8 },
  notice: {
    textAlign: 'center', padding: 8, fontSize: 10, color: '#999', backgroundColor: '#f8f8f8',
  },
});
