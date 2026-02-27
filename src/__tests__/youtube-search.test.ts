/**
 * YouTube Search Service Tests
 *
 * Validates that the search service correctly:
 * - Calls the YouTube Data API v3
 * - Parses and returns results
 * - Handles errors (quota, network)
 * - Caches results
 * - NEVER exposes or requests raw stream URLs
 */

import {
  searchYouTube,
  getVideoDetails,
  YouTubeAPIError,
} from '../services/youtube-search';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

const API_KEY = 'test_api_key';

const MOCK_SEARCH_RESPONSE = {
  items: [
    {
      id: { videoId: 'abc123' },
      snippet: {
        title: 'Test Song',
        channelTitle: 'Test Channel',
        thumbnails: { medium: { url: 'https://i.ytimg.com/vi/abc123/mqdefault.jpg' } },
        publishedAt: '2024-01-01T00:00:00Z',
      },
    },
  ],
  pageInfo: { totalResults: 100, resultsPerPage: 20 },
  nextPageToken: 'NEXT_TOKEN',
};

beforeEach(() => {
  mockFetch.mockReset();
});

describe('searchYouTube', () => {
  it('should call the YouTube Data API with correct parameters', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_SEARCH_RESPONSE,
    });

    await searchYouTube('test query', API_KEY);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('googleapis.com/youtube/v3/search');
    expect(url).toContain('part=snippet');
    expect(url).toContain('type=video');
    expect(url).toContain('videoCategoryId=10');
    expect(url).toContain('q=test+query');
    expect(url).toContain(`key=${API_KEY}`);
  });

  it('should parse results correctly', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_SEARCH_RESPONSE,
    });

    const response = await searchYouTube('test', API_KEY);

    expect(response.results).toHaveLength(1);
    expect(response.results[0]).toEqual({
      videoId: 'abc123',
      title: 'Test Song',
      channelTitle: 'Test Channel',
      thumbnailUrl: 'https://i.ytimg.com/vi/abc123/mqdefault.jpg',
      publishedAt: '2024-01-01T00:00:00Z',
    });
    expect(response.nextPageToken).toBe('NEXT_TOKEN');
    expect(response.totalResults).toBe(100);
  });

  it('should return results that contain ONLY metadata (no stream URLs)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_SEARCH_RESPONSE,
    });

    const response = await searchYouTube('test', API_KEY);

    // COMPLIANCE: Verify no stream/download URLs are exposed
    for (const result of response.results) {
      expect(result).not.toHaveProperty('streamUrl');
      expect(result).not.toHaveProperty('downloadUrl');
      expect(result).not.toHaveProperty('audioUrl');
      expect(result).not.toHaveProperty('videoUrl');
    }
  });

  it('should throw YouTubeAPIError on 403 (quota exceeded)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ error: { message: 'Quota exceeded' } }),
    });

    await expect(searchYouTube('test', API_KEY))
      .rejects
      .toThrow(YouTubeAPIError);

    try {
      await searchYouTube('test', API_KEY);
    } catch (e) {
      expect(e).toBeInstanceOf(YouTubeAPIError);
      expect((e as YouTubeAPIError).statusCode).toBe(403);
    }
  });

  it('should cache results for repeated queries', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_SEARCH_RESPONSE,
    });

    // First call — hits API
    await searchYouTube('cached query', API_KEY);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Second call — should use cache
    const cached = await searchYouTube('cached query', API_KEY);
    expect(mockFetch).toHaveBeenCalledTimes(1); // Not called again
    expect(cached.results).toHaveLength(1);
  });

  it('should support pagination with pageToken', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_SEARCH_RESPONSE,
    });

    await searchYouTube('test', API_KEY, 'PAGE_TOKEN');

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('pageToken=PAGE_TOKEN');
  });
});

describe('getVideoDetails', () => {
  it('should fetch video details by ID', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [{
          snippet: {
            title: 'Video Title',
            channelTitle: 'Channel',
            description: 'A description',
            thumbnails: { high: { url: 'https://example.com/thumb.jpg' } },
          },
          contentDetails: { duration: 'PT3M42S' },
        }],
      }),
    });

    const details = await getVideoDetails('abc123', API_KEY);

    expect(details.title).toBe('Video Title');
    expect(details.duration).toBe('PT3M42S');
    expect(details.videoId).toBe('abc123');
  });

  it('should throw on video not found', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ items: [] }),
    });

    await expect(getVideoDetails('nonexistent', API_KEY))
      .rejects
      .toThrow('Video not found');
  });
});
