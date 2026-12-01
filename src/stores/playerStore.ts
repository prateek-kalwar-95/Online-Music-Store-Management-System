import { create } from 'zustand';
import type { Music } from '@/types/database';
import { getPublicStorageUrl } from '@/utils/format';

export interface PreviewTrack {
  id: string;
  title: string;
  artistName: string;
  coverUrl: string | null;
  previewUrl: string | null;
  duration: string;
}

interface PlayerState {
  currentTrack: PreviewTrack | null;
  isPlaying: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  playMusic: (music: Music) => void;
  togglePlay: () => void;
  setPlaying: (playing: boolean) => void;
  setVolume: (volume: number) => void;
  setProgress: (currentTime: number, duration: number) => void;
  stop: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  volume: 0.8,
  currentTime: 0,
  duration: 0,

  playMusic: (music) => {
    const previewUrl = getPublicStorageUrl('music-previews', music.preview_file_path);
    const coverUrl = getPublicStorageUrl(
      'album-covers',
      music.cover_image_path || music.album?.cover_image_path
    );
    const current = get().currentTrack;

    if (current && current.id === music.id) {
      set({ isPlaying: !get().isPlaying });
      return;
    }

    set({
      currentTrack: {
        id: music.id,
        title: music.title,
        artistName: music.artist?.name ?? 'Unknown Artist',
        coverUrl,
        previewUrl,
        duration: music.duration,
      },
      isPlaying: Boolean(previewUrl),
      currentTime: 0,
      duration: 0,
    });
  },

  togglePlay: () => {
    if (!get().currentTrack?.previewUrl) return;
    set((state) => ({ isPlaying: !state.isPlaying }));
  },

  setPlaying: (isPlaying) => set({ isPlaying }),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setProgress: (currentTime, duration) => set({ currentTime, duration }),
  stop: () => set({ currentTrack: null, isPlaying: false, currentTime: 0, duration: 0 }),
}));
