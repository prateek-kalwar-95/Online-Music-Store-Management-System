-- Migration: 20261201000004_storage_mime_types.sql
-- Description: Ensure audio/x-wav and audio/wave MIME types are permitted in audio buckets

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg']
WHERE id = 'music-previews';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/flac', 'audio/ogg']
WHERE id = 'music-files';
