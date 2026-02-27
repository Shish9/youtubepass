/**
 * Local File Import Service
 *
 * COMPLIANCE NOTES:
 * - Only imports files the user selects from their device.
 * - User must confirm they have the legal right to store the file.
 * - DRM-protected files are detected and rejected.
 * - Files are copied to the app's private storage (sandboxed).
 * - No files are uploaded or shared externally.
 *
 * Supported formats: mp3, m4a, flac, wav, ogg, aac
 */

import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

// ── Types ────────────────────────────────────────────────────────────────────

export interface ImportedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  filePath: string; // path within app storage
  fileSize: number; // bytes
  format: string;
  importedAt: string; // ISO 8601
  artworkUri: string | null;
}

export interface ImportResult {
  success: boolean;
  track?: ImportedTrack;
  error?: ImportError;
}

export type ImportError =
  | { code: 'CANCELLED'; message: string }
  | { code: 'UNSUPPORTED_FORMAT'; message: string }
  | { code: 'DRM_DETECTED'; message: string }
  | { code: 'FILE_TOO_LARGE'; message: string }
  | { code: 'COPY_FAILED'; message: string }
  | { code: 'CONSENT_DENIED'; message: string };

// ── Constants ────────────────────────────────────────────────────────────────

const SUPPORTED_MIME_TYPES = [
  'audio/mpeg',       // mp3
  'audio/mp4',        // m4a
  'audio/x-m4a',      // m4a (alternative)
  'audio/flac',       // flac
  'audio/wav',        // wav
  'audio/x-wav',      // wav (alternative)
  'audio/ogg',        // ogg
  'audio/aac',        // aac
];

const SUPPORTED_EXTENSIONS = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.aac'];

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

const AUDIO_DIRECTORY = `${FileSystem.documentDirectory}audio/`;

// ── DRM Detection ────────────────────────────────────────────────────────────

/**
 * Known DRM-protected file extensions.
 * .m4p = FairPlay DRM AAC (iTunes DRM), .wma = often DRM'd Windows Media Audio
 */
const DRM_EXTENSIONS = ['.m4p', '.wma'];

/**
 * Check if a file appears to be DRM-protected.
 *
 * This performs basic checks:
 * 1. Known DRM file extensions.
 * 2. (Future) Container-level inspection for DRM atoms.
 *
 * A more thorough check can be done by attempting playback and catching
 * DRM-related errors from the audio engine.
 */
export function checkForDRM(fileName: string): {
  isDRM: boolean;
  reason?: string;
} {
  const ext = getExtension(fileName).toLowerCase();

  if (DRM_EXTENSIONS.includes(ext)) {
    return {
      isDRM: true,
      reason: `File extension "${ext}" indicates DRM protection. ` +
        'Try downloading a DRM-free version from your music store.',
    };
  }

  return { isDRM: false };
}

// ── File Import Flow ─────────────────────────────────────────────────────────

/**
 * Open the device file picker and import a selected audio file.
 *
 * Flow:
 * 1. Open document picker filtered to audio types.
 * 2. Validate format and size.
 * 3. Check for DRM.
 * 4. Copy to app private storage.
 * 5. Extract basic metadata.
 * 6. Return track info for database insertion.
 *
 * NOTE: The consent dialog ("I confirm I have the legal right...")
 * must be shown by the UI layer BEFORE calling this function.
 */
export async function pickAndImportFile(): Promise<ImportResult> {
  // Step 1: Open file picker
  const pickerResult = await DocumentPicker.getDocumentAsync({
    type: SUPPORTED_MIME_TYPES,
    copyToCacheDirectory: true,
  });

  if (pickerResult.canceled) {
    return {
      success: false,
      error: { code: 'CANCELLED', message: 'File selection cancelled.' },
    };
  }

  const file = pickerResult.assets[0];

  // Step 2: Validate format
  const ext = getExtension(file.name);
  if (!SUPPORTED_EXTENSIONS.includes(ext.toLowerCase())) {
    return {
      success: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        message: `Format "${ext}" is not supported. Supported: ${SUPPORTED_EXTENSIONS.join(', ')}`,
      },
    };
  }

  // Step 3: Validate size
  if (file.size && file.size > MAX_FILE_SIZE_BYTES) {
    return {
      success: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: `File is ${formatBytes(file.size)}. Maximum size is ${formatBytes(MAX_FILE_SIZE_BYTES)}.`,
      },
    };
  }

  // Step 4: Check for DRM
  const drmCheck = checkForDRM(file.name);
  if (drmCheck.isDRM) {
    return {
      success: false,
      error: {
        code: 'DRM_DETECTED',
        message: drmCheck.reason ?? 'File appears to be DRM-protected.',
      },
    };
  }

  // Step 5: Copy to app private storage
  try {
    await ensureAudioDirectory();
    const destFileName = `${generateId()}_${sanitizeFileName(file.name)}`;
    const destPath = `${AUDIO_DIRECTORY}${destFileName}`;
    await FileSystem.copyAsync({ from: file.uri, to: destPath });

    // Step 6: Build track metadata
    // NOTE: Full metadata extraction (ID3/Vorbis tags) would use a library
    // like music-metadata or react-native-get-music-files. For this stub,
    // we use the filename as a fallback.
    const track: ImportedTrack = {
      id: generateId(),
      title: stripExtension(file.name),
      artist: 'Unknown Artist',
      album: 'Unknown Album',
      duration: 0, // Will be determined on first playback or via metadata lib
      filePath: destPath,
      fileSize: file.size ?? 0,
      format: ext.replace('.', '').toUpperCase(),
      importedAt: new Date().toISOString(),
      artworkUri: null,
    };

    return { success: true, track };
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'COPY_FAILED',
        message: `Failed to import file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      },
    };
  }
}

// ── File Management ──────────────────────────────────────────────────────────

/**
 * Delete an imported audio file from app storage.
 */
export async function deleteImportedFile(filePath: string): Promise<void> {
  const fileInfo = await FileSystem.getInfoAsync(filePath);
  if (fileInfo.exists) {
    await FileSystem.deleteAsync(filePath);
  }
}

/**
 * Get total size of all imported audio files.
 */
export async function getStorageUsage(): Promise<number> {
  await ensureAudioDirectory();
  const files = await FileSystem.readDirectoryAsync(AUDIO_DIRECTORY);

  let totalSize = 0;
  for (const fileName of files) {
    const info = await FileSystem.getInfoAsync(`${AUDIO_DIRECTORY}${fileName}`);
    if (info.exists && !info.isDirectory) {
      totalSize += info.size ?? 0;
    }
  }

  return totalSize;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function ensureAudioDirectory(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(AUDIO_DIRECTORY);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(AUDIO_DIRECTORY, { intermediates: true });
  }
}

function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex >= 0 ? fileName.slice(dotIndex) : '';
}

function stripExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function generateId(): string {
  return `trk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
