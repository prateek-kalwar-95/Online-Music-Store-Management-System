import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Disc, Pause, Play, ShoppingCart } from 'lucide-react';
import { fetchAlbumWithTracks } from '@/services/musicService';
import { usePlayerStore } from '@/stores/playerStore';
import { useCart } from '@/hooks/useCart';
import { formatDate, formatINR, getPublicStorageUrl } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function AlbumDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { currentTrack, isPlaying, playMusic } = usePlayerStore();
  const { addItem, isAdding } = useCart();

  const { data, isLoading } = useQuery({
    queryKey: ['album-detail', id],
    queryFn: () => fetchAlbumWithTracks(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (!data?.album) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Album Not Found</h1>
        <Link to="/catalog">
          <Button variant="outline">Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const { album, tracks } = data;
  const coverUrl = getPublicStorageUrl('album-covers', album.cover_image_path);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100">
        <ArrowLeft className="h-4 w-4" /> Back to Catalog
      </Link>

      {/* Album Header */}
      <div className="flex flex-col md:flex-row gap-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="w-full md:w-64 shrink-0">
          <div className="aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            {coverUrl ? (
              <img src={coverUrl} alt={album.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc className="h-16 w-16 text-zinc-700" />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Badge>Full Album · {tracks.length} Tracks</Badge>
            <h1 className="text-3xl font-extrabold text-zinc-50 sm:text-4xl">{album.title}</h1>
            <p className="text-lg font-medium text-purple-400">{album.artist?.name}</p>
            <p className="flex items-center gap-2 text-sm text-zinc-400">
              <Calendar className="h-4 w-4 text-zinc-500" />
              Released {formatDate(album.release_date)}
            </p>
            <p className="text-xs text-zinc-400 pt-1">
              Purchasing this album grants download entitlements to all {tracks.length} included tracks.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500">Album Bundle Price</p>
              <p className="text-3xl font-bold text-zinc-100">{formatINR(album.price)}</p>
            </div>
            <Button
              size="lg"
              onClick={() => addItem({ albumId: album.id })}
              disabled={isAdding || album.availability_status !== 'AVAILABLE'}
            >
              <ShoppingCart className="h-4 w-4" />
              Add Full Album to Cart
            </Button>
          </div>
        </div>
      </div>

      {/* Tracklist */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
        <div className="border-b border-zinc-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-100">Album Tracklist</h2>
        </div>

        {tracks.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-400">No tracks currently available in this album.</div>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {tracks.map((track, idx) => {
              const playing = currentTrack?.id === track.id && isPlaying;
              return (
                <div
                  key={track.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-6 text-sm font-mono text-zinc-500">{idx + 1}</span>
                    {track.preview_file_path && (
                      <button
                        type="button"
                        onClick={() => playMusic(track)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-zinc-200 hover:bg-purple-600 hover:text-white transition-colors"
                        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
                      >
                        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                      </button>
                    )}
                    <div className="min-w-0">
                      <Link
                        to={`/music/${track.id}`}
                        className="block truncate font-medium text-zinc-100 hover:text-purple-400"
                      >
                        {track.title}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        {track.genre?.name} · {track.duration}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-zinc-200">{formatINR(track.price)}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => addItem({ musicId: track.id })}
                      disabled={isAdding}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Add Track
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
