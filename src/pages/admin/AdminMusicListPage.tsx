import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Edit, Plus, Power, Search } from 'lucide-react';
import { fetchGenres, fetchMusicCatalog, updateMusicRecord } from '@/services/musicService';
import { useDebounce } from '@/hooks/useDebounce';
import type { Music } from '@/types/database';
import { formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminMusicListPage() {
  const [query, setQuery] = useState('');
  const [genreId, setGenreId] = useState('');
  const [page, setPage] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState<Music | null>(null);

  const debouncedQuery = useDebounce(query, 300);
  const queryClient = useQueryClient();

  const { data: genres } = useQuery({ queryKey: ['genres'], queryFn: fetchGenres });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-music-list', debouncedQuery, genreId, page],
    queryFn: () =>
      fetchMusicCatalog({
        query: debouncedQuery,
        genreId: genreId || undefined,
        page,
        pageSize: 10,
        includeDeactivated: true,
      }),
  });

  const toggleMutation = useMutation({
    mutationFn: (track: Music) =>
      updateMusicRecord(track.id, {
        availability_status: track.availability_status === 'AVAILABLE' ? 'DEACTIVATED' : 'AVAILABLE',
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-music-list'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['home-featured-music'] });
      toast.success(
        `"${updated.title}" marked as ${updated.availability_status}`
      );
      setConfirmTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Music Catalog Management</h1>
          <p className="text-sm text-zinc-400">
            Add, edit, or deactivate songs. Deactivated tracks are hidden from new purchases while preserving order history.
          </p>
        </div>
        <Link to="/admin/music/new">
          <Button>
            <Plus className="h-4 w-4" /> Add New Music
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by song, artist, or album..."
            className="pl-9"
          />
        </div>
        <Select
          value={genreId}
          onChange={(e) => {
            setGenreId(e.target.value);
            setPage(1);
          }}
          className="sm:w-52"
        >
          <option value="">All Genres</option>
          {(genres ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Artist</th>
                <th className="px-4 py-3">Genre</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {(data?.items ?? []).map((track) => (
                <tr key={track.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium text-zinc-100">
                    <div>{track.title}</div>
                    {track.album && <div className="text-xs text-zinc-500">{track.album.title}</div>}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{track.artist?.name}</td>
                  <td className="px-4 py-3 text-zinc-400">{track.genre?.name}</td>
                  <td className="px-4 py-3 font-semibold text-zinc-100">{formatINR(track.price)}</td>
                  <td className="px-4 py-3 text-zinc-400">{track.duration}</td>
                  <td className="px-4 py-3">
                    <Badge variant={track.availability_status === 'AVAILABLE' ? 'success' : 'destructive'}>
                      {track.availability_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <Link to={`/admin/music/${track.id}/edit`}>
                      <Button size="sm" variant="outline">
                        <Edit className="h-3.5 w-3.5" /> Edit
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant={track.availability_status === 'AVAILABLE' ? 'destructive' : 'secondary'}
                      onClick={() => setConfirmTarget(track)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {track.availability_status === 'AVAILABLE' ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
              {(!data || data.items.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No music records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-xs text-zinc-400">
            Page {data.page} of {data.totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page >= data.totalPages}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.availability_status === 'AVAILABLE'
            ? 'Deactivate Music Track'
            : 'Activate Music Track'
        }
        description={
          confirmTarget?.availability_status === 'AVAILABLE'
            ? `Deactivating "${confirmTarget?.title}" removes it from the public storefront while preserving past customer order records.`
            : `Re-activating "${confirmTarget?.title}" makes it available for purchase again.`
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmTarget(null)}>
            Cancel
          </Button>
          <Button
            variant={confirmTarget?.availability_status === 'AVAILABLE' ? 'destructive' : 'default'}
            onClick={() => confirmTarget && toggleMutation.mutate(confirmTarget)}
            disabled={toggleMutation.isPending}
          >
            Confirm
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
