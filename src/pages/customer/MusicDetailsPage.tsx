import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Clock, Disc3, Pause, Play, ShoppingCart, Tag } from 'lucide-react';
import { fetchMusicById } from '@/services/musicService';
import { usePlayerStore } from '@/stores/playerStore';
import { useCart } from '@/hooks/useCart';
import { formatDate, formatINR, getPublicStorageUrl } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function MusicDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { currentTrack, isPlaying, playMusic } = usePlayerStore();
  const { addItem, isAdding } = useCart();

  const { data: music, isLoading } = useQuery({
    queryKey: ['music-detail', id],
    queryFn: () => fetchMusicById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!music) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Track Not Found</h1>
        <p className="text-sm text-zinc-400">This music track does not exist or has been deactivated.</p>
        <Link to="/catalog">
          <Button variant="outline">Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const coverUrl = getPublicStorageUrl(
    'album-covers',
    music.cover_image_path || music.album?.cover_image_path
  );
  const isThisPlaying = currentTrack?.id === music.id && isPlaying;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100">
        <ArrowLeft className="h-4 w-4" /> Back to Catalog
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="md:col-span-5">
          <div className="aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            {coverUrl ? (
              <img src={coverUrl} alt={music.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc3 className="h-20 w-20 text-zinc-700" />
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {music.genre && <Badge>{music.genre.name}</Badge>}
              <Badge variant={music.availability_status === 'AVAILABLE' ? 'success' : 'destructive'}>
                {music.availability_status}
              </Badge>
            </div>

            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-50 sm:text-4xl">
                {music.title}
              </h1>
              <p className="mt-1 text-lg text-purple-400 font-medium">{music.artist?.name}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm text-zinc-400 pt-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-zinc-500" />
                <span>Duration: {music.duration}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-zinc-500" />
                <span>Released: {formatDate(music.release_date)}</span>
              </div>
              {music.album && (
                <div className="col-span-2 flex items-center gap-2">
                  <Tag className="h-4 w-4 text-zinc-500" />
                  <span>
                    Album:{' '}
                    <Link to={`/albums/${music.album.id}`} className="text-zinc-200 hover:text-purple-400 underline">
                      {music.album.title}
                    </Link>
                  </span>
                </div>
              )}
            </div>

            {music.artist?.biography && (
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-4 text-sm text-zinc-400">
                <p className="font-semibold text-zinc-200 mb-1">About {music.artist.name}</p>
                <p>{music.artist.biography}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500">Digital Single Price</p>
              <p className="text-3xl font-bold text-zinc-100">{formatINR(music.price)}</p>
            </div>

            <div className="flex items-center gap-3">
              {music.preview_file_path && (
                <Button variant="outline" size="lg" onClick={() => playMusic(music)}>
                  {isThisPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isThisPlaying ? 'Pause Preview' : 'Play Preview'}
                </Button>
              )}
              <Button
                size="lg"
                onClick={() => addItem({ musicId: music.id })}
                disabled={isAdding || music.availability_status !== 'AVAILABLE'}
              >
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
