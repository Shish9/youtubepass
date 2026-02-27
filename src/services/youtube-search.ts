/**
 * YouTube Search Service
 *
 * COMPLIANCE NOTES:
 * - Uses the official YouTube Data API v3 for search.
 * - Results are for streaming only via the IFrame Player API.
 * - No audio/video download URLs are obtained or exposed.
 * - Respects API quota limits (100 units per search request).
 * - Caches results in memory (5-minute TTL) to reduce quota usage.
 *
 * @see https://developers.google.com/youtube/v3/docs/search/list
 * @see https://developers.google.com/youtube/terms/api-services-terms-of-service
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  publishedAt: string;
}

export interface YouTubeSearchResponse {
  results: YouTubeSearchResult[];
  nextPageToken: string | null;
  totalResults: number;
}

export interface YouTubeVideoDetails {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  duration: string; // ISO 8601 duration, e.g. "PT3M42S"
  thumbnailUrl: string;
}

// ── Configuration ────────────────────────────────────────────────────────────

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_RESULTS = 20;
const MUSIC_CATEGORY_ID = '10';

// ── In-Memory Cache ──────────────────────────────────────────────────────────

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<YouTubeSearchResponse>>();

function getCachedResult(key: string): YouTubeSearchResponse | null {
  const entry = searchCache.get(key);
  if (entry && Date.now() < entry.expiresAt) {
    return entry.data;
  }
  searchCache.delete(key);
  return null;
}

function setCachedResult(key: string, data: YouTubeSearchResponse): void {
  searchCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

// ── API Functions ────────────────────────────────────────────────────────────

/**
 * Search YouTube for music videos.
 *
 * @param query - Search query string
 * @param apiKey - YouTube Data API key
 * @param pageToken - Pagination token for next page of results
 * @returns Search results for streaming (NOT downloading)
 */
export async function searchYouTube(
  query: string,
  apiKey: string,
  pageToken?: string,
): Promise<YouTubeSearchResponse> {
  const cacheKey = `${query}:${pageToken ?? ''}`;
  const cached = getCachedResult(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoCategoryId: MUSIC_CATEGORY_ID,
    q: query,
    maxResults: String(MAX_RESULTS),
    key: apiKey,
  });

  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const response = await fetch(`${YOUTUBE_API_BASE}/search?${params}`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new YouTubeAPIError(
      response.status,
      error?.error?.message ?? 'YouTube API request failed',
    );
  }

  const data = await response.json();

  const result: YouTubeSearchResponse = {
    results: data.items.map((item: any) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnailUrl: item.snippet.thumbnails?.medium?.url ?? '',
      publishedAt: item.snippet.publishedAt,
    })),
    nextPageToken: data.nextPageToken ?? null,
    totalResults: data.pageInfo?.totalResults ?? 0,
  };

  setCachedResult(cacheKey, result);
  return result;
}

/**
 * Get detailed information about a specific video.
 *
 * @param videoId - YouTube video ID
 * @param apiKey - YouTube Data API key
 * @returns Video details (metadata only — no stream URLs)
 */
export async function getVideoDetails(
  videoId: string,
  apiKey: string,
): Promise<YouTubeVideoDetails> {
  const params = new URLSearchParams({
    part: 'snippet,contentDetails',
    id: videoId,
    key: apiKey,
  });

  const response = await fetch(`${YOUTUBE_API_BASE}/videos?${params}`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new YouTubeAPIError(
      response.status,
      error?.error?.message ?? 'YouTube API request failed',
    );
  }

  const data = await response.json();

  if (!data.items || data.items.length === 0) {
    throw new YouTubeAPIError(404, `Video not found: ${videoId}`);
  }

  const item = data.items[0];
  return {
    videoId,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    description: item.snippet.description,
    duration: item.contentDetails.duration,
    thumbnailUrl: item.snippet.thumbnails?.high?.url ?? '',
  };
}

// ── Error Class ──────────────────────────────────────────────────────────────

export class YouTubeAPIError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'YouTubeAPIError';
  }
}
