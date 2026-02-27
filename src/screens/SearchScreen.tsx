/**
 * Search Screen — YouTube search and streaming playback.
 *
 * COMPLIANCE:
 * - Search results come from the YouTube Data API v3.
 * - Playback is via the official YouTube IFrame Player (no downloads).
 * - Results are clearly marked as "Stream only".
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { searchYouTube, YouTubeSearchResult, YouTubeAPIError } from '../services/youtube-search';
import { usePlayerStore } from '../store/player-store';

// TODO: Replace with actual API key from environment config
const YOUTUBE_API_KEY = '__YOUTUBE_API_KEY__';

export function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setCurrentTrack = usePlayerStore((s) => s.setCurrentTrack);

  // Debounced search
  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (text.trim().length < 2) {
      setResults([]);
      setError(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await searchYouTube(text, YOUTUBE_API_KEY);
        setResults(response.results);
        setNextPageToken(response.nextPageToken);
      } catch (err) {
        if (err instanceof YouTubeAPIError) {
          if (err.statusCode === 403) {
            setError('YouTube API quota exceeded. Please try again later.');
          } else {
            setError(err.message);
          }
        } else {
          setError('Network error. Check your connection.');
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);
  }, []);

  // Play a YouTube result via official streaming
  const handlePlay = useCallback((item: YouTubeSearchResult) => {
    // COMPLIANCE: This sets up streaming via the YouTube IFrame Player.
    // No audio is downloaded or extracted.
    setCurrentTrack({
      id: item.videoId,
      title: item.title,
      artist: item.channelTitle,
      source: 'youtube',
      videoId: item.videoId,
      thumbnailUrl: item.thumbnailUrl,
      duration: 0, // Will be provided by the YouTube player
    });
  }, [setCurrentTrack]);

  // Load more results
  const handleLoadMore = useCallback(async () => {
    if (!nextPageToken || isLoading) return;
    setIsLoading(true);
    try {
      const response = await searchYouTube(query, YOUTUBE_API_KEY, nextPageToken);
      setResults((prev) => [...prev, ...response.results]);
      setNextPageToken(response.nextPageToken);
    } catch {
      // Silently fail on pagination — user can retry
    } finally {
      setIsLoading(false);
    }
  }, [nextPageToken, isLoading, query]);

  const renderItem = useCallback(({ item }: { item: YouTubeSearchResult }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => handlePlay(item)}
      accessibilityLabel={`Stream ${item.title} by ${item.channelTitle}`}
      accessibilityHint="Opens the YouTube player for streaming"
    >
      <Image source={{ uri: item.thumbnailUrl }} style={styles.thumbnail} />
      <View style={styles.resultText}>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.channel}>{item.channelTitle}</Text>
        <Text style={styles.streamBadge}>Stream only</Text>
      </View>
    </TouchableOpacity>
  ), [handlePlay]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search YouTube..."
        value={query}
        onChangeText={handleSearch}
        returnKeyType="search"
        accessibilityLabel="Search YouTube for music"
      />

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item) => item.videoId}
        renderItem={renderItem}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isLoading ? <ActivityIndicator size="small" /> : null}
        ListEmptyComponent={
          !isLoading && query.length >= 2 ? (
            <Text style={styles.emptyText}>No results found.</Text>
          ) : null
        }
      />

      {/* Compliance notice */}
      <Text style={styles.complianceNotice}>
        YouTube content is streamed only. No downloads permitted.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 8 },
  searchInput: {
    margin: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    fontSize: 16,
  },
  resultItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  thumbnail: { width: 120, height: 68, borderRadius: 4 },
  resultText: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  channel: { fontSize: 12, color: '#666', marginTop: 2 },
  streamBadge: {
    fontSize: 10,
    color: '#0066cc',
    marginTop: 4,
    fontWeight: '500',
  },
  errorContainer: {
    margin: 12,
    padding: 12,
    backgroundColor: '#fff0f0',
    borderRadius: 8,
  },
  errorText: { color: '#cc0000', fontSize: 14 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#999' },
  complianceNotice: {
    textAlign: 'center',
    padding: 8,
    fontSize: 10,
    color: '#999',
    backgroundColor: '#f8f8f8',
  },
});
