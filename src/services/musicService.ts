import { supabase } from '@/lib/supabase';
import type { Album, Artist, Genre, Music, AvailabilityStatus } from '@/types/database';

export interface MusicSearchParams {
  query?: string;
  genreId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'title_asc' | 'title_desc';
  page?: number;
  pageSize?: number;
  includeDeactivated?: boolean;
}

export interface PaginatedMusicResult {
  items: Music[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function fetchMusicCatalog(
  params: MusicSearchParams = {}
): Promise<PaginatedMusicResult> {
  const {
    query = '',
    genreId = '',
    minPrice,
    maxPrice,
    sortBy = 'newest',
    page = 1,
    pageSize = 12,
    includeDeactivated = false,
  } = params;

  const trimmed = query.trim();
  let matchingArtistIds: string[] = [];
  let matchingAlbumIds: string[] = [];

  if (trimmed) {
    const [artistRes, albumRes] = await Promise.all([
      supabase.from('artists').select('id').ilike('name', `%${trimmed}%`),
      supabase.from('albums').select('id').ilike('title', `%${trimmed}%`),
    ]);
    matchingArtistIds = (artistRes.data ?? []).map((a) => a.id);
    matchingAlbumIds = (albumRes.data ?? []).map((al) => al.id);
  }

  let dbQuery = supabase
    .from('music')
    .select(
      `
      *,
      artist:artists(*),
      album:albums(*),
      genre:genres(*)
    `,
      { count: 'exact' }
    );

  if (!includeDeactivated) {
    dbQuery = dbQuery.eq('availability_status', 'AVAILABLE');
  }

  if (genreId) {
    dbQuery = dbQuery.eq('genre_id', genreId);
  }

  if (minPrice !== undefined && !Number.isNaN(minPrice)) {
    dbQuery = dbQuery.gte('price', minPrice);
  }

  if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
    dbQuery = dbQuery.lte('price', maxPrice);
  }

  if (trimmed) {
    const safePattern = trimmed.replace(/[%_,()]/g, '');
    const orParts = [`title.ilike.%${safePattern}%`];
    if (matchingArtistIds.length > 0) {
      orParts.push(`artist_id.in.(${matchingArtistIds.join(',')})`);
    }
    if (matchingAlbumIds.length > 0) {
      orParts.push(`album_id.in.(${matchingAlbumIds.join(',')})`);
    }
    dbQuery = dbQuery.or(orParts.join(','));
  }

  switch (sortBy) {
    case 'price_asc':
      dbQuery = dbQuery.order('price', { ascending: true });
      break;
    case 'price_desc':
      dbQuery = dbQuery.order('price', { ascending: false });
      break;
    case 'title_asc':
      dbQuery = dbQuery.order('title', { ascending: true });
      break;
    case 'title_desc':
      dbQuery = dbQuery.order('title', { ascending: false });
      break;
    case 'newest':
    default:
      dbQuery = dbQuery.order('created_at', { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  dbQuery = dbQuery.range(from, to);

  const { data, error, count } = await dbQuery;
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data ?? []) as Music[],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchMusicById(id: string): Promise<Music | null> {
  const { data, error } = await supabase
    .from('music')
    .select(
      `
      *,
      artist:artists(*),
      album:albums(*),
      genre:genres(*)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Music | null;
}

export async function fetchAlbums(includeDeactivated = false): Promise<Album[]> {
  let q = supabase
    .from('albums')
    .select('*, artist:artists(*)')
    .order('created_at', { ascending: false });

  if (!includeDeactivated) {
    q = q.eq('availability_status', 'AVAILABLE');
  }

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Album[];
}

export async function fetchAlbumWithTracks(
  albumId: string
): Promise<{ album: Album | null; tracks: Music[] }> {
  const [albumRes, tracksRes] = await Promise.all([
    supabase.from('albums').select('*, artist:artists(*)').eq('id', albumId).maybeSingle(),
    supabase
      .from('music')
      .select('*, artist:artists(*), genre:genres(*), album:albums(*)')
      .eq('album_id', albumId)
      .eq('availability_status', 'AVAILABLE')
      .order('created_at', { ascending: true }),
  ]);

  if (albumRes.error) throw new Error(albumRes.error.message);
  if (tracksRes.error) throw new Error(tracksRes.error.message);

  return {
    album: albumRes.data as Album | null,
    tracks: (tracksRes.data ?? []) as Music[],
  };
}

export async function fetchArtists(): Promise<Artist[]> {
  const { data, error } = await supabase.from('artists').select('*').order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Artist[];
}

export async function fetchGenres(): Promise<Genre[]> {
  const { data, error } = await supabase.from('genres').select('*').order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Genre[];
}

export async function uploadStorageFile(
  bucket: 'album-covers' | 'music-previews' | 'music-files' | 'avatars',
  file: File,
  folder = ''
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const cleanName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = folder ? `${folder}/${cleanName}` : cleanName;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });

  if (error) throw new Error(`Upload failed (${bucket}): ${error.message}`);
  return path;
}

// Admin Catalog CRUD
export async function createMusicRecord(payload: {
  title: string;
  artist_id: string;
  album_id?: string | null;
  genre_id: string;
  price: number;
  duration: string;
  release_date?: string | null;
  cover_image_path?: string | null;
  preview_file_path?: string | null;
  audio_file_path?: string | null;
  availability_status: AvailabilityStatus;
}): Promise<Music> {
  const { data, error } = await supabase
    .from('music')
    .insert({
      ...payload,
      album_id: payload.album_id || null,
      release_date: payload.release_date || null,
    })
    .select('*, artist:artists(*), album:albums(*), genre:genres(*)')
    .single();

  if (error) throw new Error(error.message);
  return data as Music;
}

export async function updateMusicRecord(
  id: string,
  payload: Partial<{
    title: string;
    artist_id: string;
    album_id: string | null;
    genre_id: string;
    price: number;
    duration: string;
    release_date: string | null;
    cover_image_path: string | null;
    preview_file_path: string | null;
    audio_file_path: string | null;
    availability_status: AvailabilityStatus;
  }>
): Promise<Music> {
  const { data, error } = await supabase
    .from('music')
    .update(payload)
    .eq('id', id)
    .select('*, artist:artists(*), album:albums(*), genre:genres(*)')
    .single();

  if (error) throw new Error(error.message);
  return data as Music;
}

export async function upsertArtist(payload: {
  id?: string;
  name: string;
  biography?: string;
  image_path?: string | null;
}): Promise<Artist> {
  if (payload.id) {
    const { data, error } = await supabase
      .from('artists')
      .update({
        name: payload.name,
        biography: payload.biography ?? null,
        image_path: payload.image_path ?? null,
      })
      .eq('id', payload.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Artist;
  }

  const { data, error } = await supabase
    .from('artists')
    .insert({
      name: payload.name,
      biography: payload.biography ?? null,
      image_path: payload.image_path ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Artist;
}

export async function deleteArtist(id: string): Promise<void> {
  const { error } = await supabase.from('artists').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertAlbum(payload: {
  id?: string;
  title: string;
  artist_id: string;
  price: number;
  release_date?: string | null;
  cover_image_path?: string | null;
  availability_status: AvailabilityStatus;
}): Promise<Album> {
  if (payload.id) {
    const { data, error } = await supabase
      .from('albums')
      .update({
        title: payload.title,
        artist_id: payload.artist_id,
        price: payload.price,
        release_date: payload.release_date || null,
        cover_image_path: payload.cover_image_path ?? null,
        availability_status: payload.availability_status,
      })
      .eq('id', payload.id)
      .select('*, artist:artists(*)')
      .single();
    if (error) throw new Error(error.message);
    return data as Album;
  }

  const { data, error } = await supabase
    .from('albums')
    .insert({
      title: payload.title,
      artist_id: payload.artist_id,
      price: payload.price,
      release_date: payload.release_date || null,
      cover_image_path: payload.cover_image_path ?? null,
      availability_status: payload.availability_status,
    })
    .select('*, artist:artists(*)')
    .single();
  if (error) throw new Error(error.message);
  return data as Album;
}

export async function upsertGenre(payload: {
  id?: string;
  name: string;
  description?: string;
}): Promise<Genre> {
  if (payload.id) {
    const { data, error } = await supabase
      .from('genres')
      .update({ name: payload.name, description: payload.description ?? null })
      .eq('id', payload.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Genre;
  }

  const { data, error } = await supabase
    .from('genres')
    .insert({ name: payload.name, description: payload.description ?? null })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Genre;
}

export async function deleteGenre(id: string): Promise<void> {
  const { error } = await supabase.from('genres').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
