/**
 * YouTube Player Component
 *
 * COMPLIANCE NOTES:
 * - Plays YouTube content ONLY through the official IFrame Player API.
 * - The WebView renders the actual YouTube player (required by ToS).
 * - No raw audio/video stream URLs are extracted or cached.
 * - The player must remain visible on screen (ToS requirement).
 * - Background playback of YouTube content is NOT supported unless
 *   the user has YouTube Premium.
 *
 * Communication between React Native and the WebView uses postMessage.
 *
 * @see https://developers.google.com/youtube/iframe_api_reference
 * @see https://developers.google.com/youtube/terms/api-services-terms-of-service
 */

import React, { useCallback, useRef, useImperativeHandle, forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';

// ── Types ────────────────────────────────────────────────────────────────────

export interface YouTubePlayerRef {
  loadVideo: (videoId: string) => void;
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  stop: () => void;
}

export interface YouTubePlayerProps {
  /** Initial video ID to load (optional) */
  initialVideoId?: string;
  /** Called when the player is ready */
  onReady?: () => void;
  /** Called when playback state changes */
  onStateChange?: (state: YouTubePlayerState) => void;
  /** Called on player error */
  onError?: (errorCode: number) => void;
  /** Minimum height for the player (YouTube ToS requires visibility) */
  minHeight?: number;
}

export enum YouTubePlayerState {
  UNSTARTED = -1,
  ENDED = 0,
  PLAYING = 1,
  PAUSED = 2,
  BUFFERING = 3,
  CUED = 5,
}

// ── HTML Template ────────────────────────────────────────────────────────────

/**
 * The HTML page loaded in the WebView that hosts the YouTube IFrame Player.
 *
 * COMPLIANCE: This uses the official YouTube IFrame Player API.
 * The player is visible and functional — not hidden or bypassed.
 */
function getPlayerHTML(initialVideoId?: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #000; overflow: hidden; }
    #player { width: 100%; height: 100vh; }
  </style>
</head>
<body>
  <div id="player"></div>
  <script src="https://www.youtube.com/iframe_api"></script>
  <script>
    var player;

    function onYouTubeIframeAPIReady() {
      player = new YT.Player('player', {
        height: '100%',
        width: '100%',
        videoId: '${initialVideoId ?? ''}',
        playerVars: {
          autoplay: 0,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          fs: 0
        },
        events: {
          onReady: function(event) {
            sendMessage({ type: 'READY' });
          },
          onStateChange: function(event) {
            sendMessage({ type: 'STATE_CHANGE', state: event.data });
          },
          onError: function(event) {
            sendMessage({ type: 'ERROR', code: event.data });
          }
        }
      });
    }

    function sendMessage(data) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
      }
    }

    // Receive commands from React Native
    document.addEventListener('message', handleMessage);
    window.addEventListener('message', handleMessage);

    function handleMessage(event) {
      try {
        var data = JSON.parse(event.data);
        if (!player || !player.loadVideoById) return;

        switch (data.command) {
          case 'LOAD':
            player.loadVideoById(data.videoId);
            break;
          case 'PLAY':
            player.playVideo();
            break;
          case 'PAUSE':
            player.pauseVideo();
            break;
          case 'SEEK':
            player.seekTo(data.seconds, true);
            break;
          case 'STOP':
            player.stopVideo();
            break;
        }
      } catch (e) {
        // Ignore non-JSON messages
      }
    }
  </script>
</body>
</html>
`;
}

// ── Component ────────────────────────────────────────────────────────────────

export const YouTubePlayer = forwardRef<YouTubePlayerRef, YouTubePlayerProps>(
  function YouTubePlayer(props, ref) {
    const { initialVideoId, onReady, onStateChange, onError, minHeight = 200 } = props;
    const webViewRef = useRef<WebView>(null);

    // Send a command to the WebView YouTube player
    const sendCommand = useCallback((command: string, params: Record<string, any> = {}) => {
      webViewRef.current?.postMessage(
        JSON.stringify({ command, ...params }),
      );
    }, []);

    // Expose player controls to parent via ref
    useImperativeHandle(ref, () => ({
      loadVideo: (videoId: string) => sendCommand('LOAD', { videoId }),
      play: () => sendCommand('PLAY'),
      pause: () => sendCommand('PAUSE'),
      seekTo: (seconds: number) => sendCommand('SEEK', { seconds }),
      stop: () => sendCommand('STOP'),
    }), [sendCommand]);

    // Handle messages from the WebView
    const handleMessage = useCallback((event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);

        switch (data.type) {
          case 'READY':
            onReady?.();
            break;
          case 'STATE_CHANGE':
            onStateChange?.(data.state as YouTubePlayerState);
            break;
          case 'ERROR':
            onError?.(data.code);
            break;
        }
      } catch {
        // Ignore non-JSON messages
      }
    }, [onReady, onStateChange, onError]);

    return (
      <View style={[styles.container, { minHeight }]}>
        <WebView
          ref={webViewRef}
          source={{ html: getPlayerHTML(initialVideoId) }}
          style={styles.webView}
          javaScriptEnabled={true}
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback={true}
          onMessage={handleMessage}
          // Security: prevent WebView from accessing local files
          allowFileAccess={false}
          // Security: restrict navigation to YouTube domains
          onShouldStartLoadWithRequest={(request) => {
            const url = request.url;
            return (
              url.startsWith('about:') ||
              url.startsWith('https://www.youtube.com') ||
              url.startsWith('https://youtube.com') ||
              url.startsWith('https://www.google.com') ||
              url.startsWith('data:')
            );
          }}
        />
      </View>
    );
  },
);

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000',
  },
});
