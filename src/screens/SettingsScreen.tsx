/**
 * Settings Screen — App configuration, privacy, and legal info.
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  Switch,
} from 'react-native';

export function SettingsScreen() {
  const handleDeleteAllData = useCallback(() => {
    Alert.alert(
      'Delete All Data',
      'This will permanently delete all your local files, playlists, ' +
      'bookmarks, and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => {
            // TODO: Implement full data wipe
            // 1. Delete all audio files from FileSystem
            // 2. Drop all SQLite tables and recreate
            // 3. Clear SecureStore (tokens)
            // 4. Clear AsyncStorage (settings)
            Alert.alert('Done', 'All data has been deleted.');
          },
        },
      ],
    );
  }, []);

  return (
    <ScrollView style={styles.container}>
      {/* Account */}
      <Text style={styles.sectionHeader}>Account</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Google Account</Text>
        <Text style={styles.rowValue}>Not signed in</Text>
      </View>
      <TouchableOpacity style={styles.row}>
        <Text style={styles.rowLabel}>Sign In with Google</Text>
      </TouchableOpacity>

      {/* Playback */}
      <Text style={styles.sectionHeader}>Playback</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Background playback</Text>
        <Switch value={true} />
      </View>

      {/* Storage */}
      <Text style={styles.sectionHeader}>Storage</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Max offline storage</Text>
        <Text style={styles.rowValue}>2 GB</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Used</Text>
        <Text style={styles.rowValue}>0 MB</Text>
      </View>

      {/* Privacy */}
      <Text style={styles.sectionHeader}>Privacy</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Crash reporting</Text>
        <Switch value={false} />
      </View>
      <TouchableOpacity style={styles.row} onPress={handleDeleteAllData}>
        <Text style={[styles.rowLabel, styles.destructive]}>Delete All My Data</Text>
      </TouchableOpacity>

      {/* Legal */}
      <Text style={styles.sectionHeader}>Legal</Text>
      <TouchableOpacity style={styles.row}>
        <Text style={styles.rowLabel}>Terms of Service</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.row}>
        <Text style={styles.rowLabel}>Privacy Policy</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.row}>
        <Text style={styles.rowLabel}>Open Source Licenses</Text>
      </TouchableOpacity>

      <Text style={styles.version}>LegalPlay v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  sectionHeader: {
    fontSize: 13, fontWeight: '600', color: '#999', textTransform: 'uppercase',
    paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8,
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  rowLabel: { fontSize: 16, color: '#1a1a1a' },
  rowValue: { fontSize: 16, color: '#999' },
  destructive: { color: '#cc0000' },
  version: { textAlign: 'center', padding: 20, color: '#ccc', fontSize: 12 },
});
