import { supabase } from '@/lib/supabase';
import type { PurchasedMusic } from '@/types/database';

export async function fetchPurchasedMusicLibrary(): Promise<PurchasedMusic[]> {
  const { data, error } = await supabase
    .from('purchased_music')
    .select(
      `
      *,
      music:music(
        *,
        artist:artists(*),
        album:albums(*),
        genre:genres(*)
      )
    `
    )
    .order('purchased_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as PurchasedMusic[];
}

export async function requestAuthorizedDownload(musicId: string): Promise<{
  download_url: string;
  expires_in: number;
  title: string;
  file_name: string;
}> {
  const { data, error } = await supabase.functions.invoke('download-music', {
    body: { music_id: musicId },
  });

  if (error) {
    throw new Error(error.message || 'Download authorization failed');
  }

  if (!data?.success) {
    throw new Error(data?.error || 'Unauthorized download request');
  }

  return data.data;
}
