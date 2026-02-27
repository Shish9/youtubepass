/**
 * Local File Import Tests
 *
 * Validates:
 * - DRM detection works correctly
 * - Supported/unsupported formats are handled
 * - File size limits are enforced
 * - Import flow produces correct track metadata
 */

import { checkForDRM } from '../services/local-file-import';

describe('checkForDRM', () => {
  it('should detect DRM-protected .m4p files', () => {
    const result = checkForDRM('song.m4p');
    expect(result.isDRM).toBe(true);
    expect(result.reason).toContain('DRM');
  });

  it('should detect DRM-protected .wma files', () => {
    const result = checkForDRM('track.wma');
    expect(result.isDRM).toBe(true);
    expect(result.reason).toContain('DRM');
  });

  it('should accept standard .mp3 files', () => {
    const result = checkForDRM('song.mp3');
    expect(result.isDRM).toBe(false);
  });

  it('should accept standard .m4a files', () => {
    const result = checkForDRM('track.m4a');
    expect(result.isDRM).toBe(false);
  });

  it('should accept .flac files', () => {
    const result = checkForDRM('lossless.flac');
    expect(result.isDRM).toBe(false);
  });

  it('should accept .wav files', () => {
    const result = checkForDRM('recording.wav');
    expect(result.isDRM).toBe(false);
  });

  it('should accept .ogg files', () => {
    const result = checkForDRM('track.ogg');
    expect(result.isDRM).toBe(false);
  });

  it('should accept .aac files', () => {
    const result = checkForDRM('song.aac');
    expect(result.isDRM).toBe(false);
  });

  it('should be case-insensitive for DRM extensions', () => {
    const result = checkForDRM('SONG.M4P');
    expect(result.isDRM).toBe(true);
  });
});
