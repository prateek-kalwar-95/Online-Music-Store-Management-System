import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit, Plus } from 'lucide-react';
import { fetchAlbums, fetchArtists, uploadStorageFile, upsertAlbum } from '@/services/musicService';
import type { Album, AvailabilityStatus } from '@/types/database';
import { formatDate, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminAlbumsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Album | null>(null);
  const [title, setTitle] = useState('');
  const [artistId, setArtistId] = useState('');
  const [price, setPrice] = useState('249');
  const [releaseDate, setReleaseDate] = useState('');
  const [status, setStatus] = useState<AvailabilityStatus>('AVAILABLE');
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const { data: albums, isLoading } = useQuery({
    queryKey: ['admin-albums'],
    queryFn: () => fetchAlbums(true),
  });

  const { data: artists } = useQuery({
    queryKey: ['artists'],
    queryFn: fetchArtists,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      let coverPath = editing?.cover_image_path ?? null;
      if (coverFile) {
        coverPath = await uploadStorageFile('album-covers', coverFile, 'albums');
      }
      return upsertAlbum({
        id: editing?.id,
        title,
        artist_id: artistId,
        price: Number(price),
        release_date: releaseDate || null,
        cover_image_path: coverPath,
        availability_status: status,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-albums'] });
      queryClient.invalidateQueries({ queryKey: ['home-albums'] });
      toast.success(editing ? 'Album updated' : 'Album created');
      setDialogOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setArtistId(artists?.[0]?.id || '');
    setPrice('249');
    setReleaseDate(new Date().toISOString().split('T')[0]);
    setStatus('AVAILABLE');
    setCoverFile(null);
    setDialogOpen(true);
  };

  const openEdit = (album: Album) => {
    setEditing(album);
    setTitle(album.title);
    setArtistId(album.artist_id);
    setPrice(String(album.price));
    setReleaseDate(album.release_date || '');
    setStatus(album.availability_status);
    setCoverFile(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Album Management</h1>
          <p className="text-sm text-zinc-400">Manage albums and bundle pricing</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Album
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Album Title</th>
                <th className="px-4 py-3">Artist</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Release Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {(albums ?? []).map((al) => (
                <tr key={al.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium text-zinc-100">{al.title}</td>
                  <td className="px-4 py-3 text-zinc-300">{al.artist?.name}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(al.price)}</td>
                  <td className="px-4 py-3 text-zinc-500">{formatDate(al.release_date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={al.availability_status === 'AVAILABLE' ? 'success' : 'destructive'}>
                      {al.availability_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => openEdit(al)}>
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Edit Album' : 'Create New Album'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label>Album Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Artist</Label>
            <Select value={artistId} onChange={(e) => setArtistId(e.target.value)} required>
              <option value="">Select artist...</option>
              {(artists ?? []).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Price (INR)</Label>
              <Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Release Date</Label>
              <Input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as AvailabilityStatus)}>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="DEACTIVATED">DEACTIVATED</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Cover Artwork</Label>
              <Input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saveMutation.isPending}>Save Album</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
