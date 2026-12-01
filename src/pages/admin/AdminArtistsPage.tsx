import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { deleteArtist, fetchArtists, upsertArtist } from '@/services/musicService';
import type { Artist } from '@/types/database';
import { formatDate } from '@/utils/format';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminArtistsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Artist | null>(null);
  const [name, setName] = useState('');
  const [biography, setBiography] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Artist | null>(null);

  const { data: artists, isLoading } = useQuery({
    queryKey: ['artists'],
    queryFn: fetchArtists,
  });

  const saveMutation = useMutation({
    mutationFn: () => upsertArtist({ id: editing?.id, name, biography }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artists'] });
      toast.success(editing ? 'Artist updated' : 'Artist created');
      setDialogOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteArtist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artists'] });
      toast.success('Artist removed');
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openNew = () => {
    setEditing(null);
    setName('');
    setBiography('');
    setDialogOpen(true);
  };

  const openEdit = (artist: Artist) => {
    setEditing(artist);
    setName(artist.name);
    setBiography(artist.biography || '');
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Artist Management</h1>
          <p className="text-sm text-zinc-400">Create and update artists associated with tracks and albums</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Artist
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Biography</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {(artists ?? []).map((artist) => (
                <tr key={artist.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium text-zinc-100">{artist.name}</td>
                  <td className="px-4 py-3 text-zinc-400 max-w-md truncate">{artist.biography || '—'}</td>
                  <td className="px-4 py-3 text-zinc-500">{formatDate(artist.created_at)}</td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <Button size="sm" variant="outline" onClick={() => openEdit(artist)}>
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(artist)}>
                      <Trash2 className="h-3.5 w-3.5" /> Delete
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
        title={editing ? 'Edit Artist' : 'Add New Artist'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="artistName">Artist Name</Label>
            <Input id="artistName" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="artistBio">Biography</Label>
            <Textarea id="artistBio" value={biography} onChange={(e) => setBiography(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              Save Artist
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Artist"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Associated albums and tracks may also be affected.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            disabled={deleteMutation.isPending}
          >
            Confirm Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
