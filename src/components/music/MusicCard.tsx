import { Link } from 'react-router-dom';
import { Disc3, Pause, Play, ShoppingCart } from 'lucide-react';
import type { Music } from '@/types/database';
import { formatINR, getPublicStorageUrl } from '@/utils/format';
import { usePlayerStore } from '@/stores/playerStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface MusicCardProps {
  music: Music;
  onAddToCart: (musicId: string) => void;
  isAdding?: boolean;
}

export function MusicCard({ music, onAddToCart, isAdding }: MusicCardProps) {
  const { currentTrack, isPlaying, playMusic } = usePlayerStore();
  const isThisTrackPlaying = currentTrack?.id === music.id && isPlaying;
  const coverUrl = getPublicStorageUrl(
    'album-covers',
    music.cover_image_path || music.album?.cover_image_path
  );
  const hasPreview = Boolean(music.preview_file_path);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 transition-all hover:border-purple-500/40 hover:bg-zinc-900/50">
      <div className="relative aspect-square overflow-hidden bg-zinc-900">
        <Link to={`/music/${music.id}`} className="block h-full w-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={music.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-zinc-900">
              <Disc3 className="h-14 w-14 text-zinc-700" />
            </div>
          )}
        </Link>

        {hasPreview && (
          <button
            type="button"
            onClick={() => playMusic(music)}
            aria-label={isThisTrackPlaying ? `Pause ${music.title}` : `Preview ${music.title}`}
            className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-purple-600 text-white shadow-lg transition-all hover:bg-purple-500 hover:scale-105"
          >
            {isThisTrackPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 ml-0.5" />
            )}
          </button>
        )}

        {music.genre && (
          <div className="absolute top-3 left-3">
            <Badge variant="secondary" className="bg-black/75 backdrop-blur-xs border-zinc-700/70">
              {music.genre.name}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <Link
            to={`/music/${music.id}`}
            className="block truncate text-base font-semibold text-zinc-100 hover:text-purple-400 transition-colors"
          >
            {music.title}
          </Link>
          <p className="truncate text-sm text-zinc-400 mt-0.5">
            {music.artist?.name ?? 'Unknown Artist'}
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
            {music.album && (
              <Link to={`/albums/${music.album.id}`} className="truncate hover:text-zinc-300">
                {music.album.title}
              </Link>
            )}
            <span>·</span>
            <span>{music.duration}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
          <span className="text-base font-bold text-zinc-100">{formatINR(music.price)}</span>
          <Button
            size="sm"
            onClick={() => onAddToCart(music.id)}
            disabled={isAdding || music.availability_status !== 'AVAILABLE'}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}
