import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Disc3, Download, Library, Loader2, Pause, Play } from 'lucide-react';
import { fetchPurchasedMusicLibrary, requestAuthorizedDownload } from '@/services/libraryService';
import { usePlayerStore } from '@/stores/playerStore';
import { formatDate, getPublicStorageUrl } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function PurchasedLibraryPage() {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { currentTrack, isPlaying, playMusic } = usePlayerStore();

  const { data: items, isLoading } = useQuery({
    queryKey: ['purchased-library'],
    queryFn: fetchPurchasedMusicLibrary,
  });

  const handleDownload = async (musicId: string) => {
    setDownloadingId(musicId);
    try {
      const res = await requestAuthorizedDownload(musicId);
      const link = document.createElement('a');
      link.href = res.download_url;
      link.setAttribute('download', res.file_name);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Downloading "${res.title}" (authorized signed URL)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Purchased Music Library</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Module 0.7 Music Delivery — Verified entitlements served via short-lived signed URLs from private storage
          </p>
        </div>
        <Link to="/orders">
          <Button variant="outline" size="sm">View Order History</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : !items || items.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-zinc-400">
            <Library className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Your music library is empty</h2>
            <p className="text-sm text-zinc-400">
              Complete a purchase to unlock full high-quality audio downloads here.
            </p>
          </div>
          <Link to="/catalog">
            <Button>Browse Music Catalog</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((entry) => {
            const track = entry.music;
            if (!track) return null;
            const cover = getPublicStorageUrl(
              'album-covers',
              track.cover_image_path || track.album?.cover_image_path
            );
            const playing = currentTrack?.id === track.id && isPlaying;

            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {cover ? (
                    <img
                      src={cover}
                      alt={track.title}
                      className="h-16 w-16 rounded-lg object-cover border border-zinc-800 shrink-0"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 shrink-0">
                      <Disc3 className="h-7 w-7 text-zinc-600" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/music/${track.id}`}
                        className="truncate font-semibold text-zinc-100 hover:text-purple-400"
                      >
                        {track.title}
                      </Link>
                      {track.genre && (
                        <Badge variant="secondary" className="text-[10px]">
                          {track.genre.name}
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-sm text-zinc-400">
                      {track.artist?.name} · {track.duration}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Purchased {formatDate(entry.purchased_at)} · Order{' '}
                      <Link
                        to={`/orders/${entry.order_id}`}
                        className="font-mono text-purple-400 hover:underline"
                      >
                        #{entry.order_id.slice(0, 8).toUpperCase()}
                      </Link>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {track.preview_file_path && (
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => playMusic(track)}
                      title={playing ? 'Pause preview' : 'Play preview'}
                    >
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => handleDownload(track.id)}
                    disabled={downloadingId === track.id}
                  >
                    {downloadingId === track.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Download
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
