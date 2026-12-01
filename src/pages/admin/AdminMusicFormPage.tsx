import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import {
  createMusicRecord,
  fetchAlbums,
  fetchArtists,
  fetchGenres,
  fetchMusicById,
  updateMusicRecord,
  uploadStorageFile,
} from '@/services/musicService';
import type { AvailabilityStatus } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';

const musicSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  artist_id: z.string().min(1, 'Artist is required'),
  album_id: z.string().optional(),
  genre_id: z.string().min(1, 'Genre is required'),
  price: z.coerce.number().min(0, 'Price must be non-negative'),
  duration: z.string().min(2, 'Duration is required (e.g., 3:45)'),
  release_date: z.string().optional(),
  availability_status: z.enum(['AVAILABLE', 'DEACTIVATED']),
});

type MusicFormValues = z.infer<typeof musicSchema>;

export function AdminMusicFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [fullAudioFile, setFullAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: artists } = useQuery({ queryKey: ['artists'], queryFn: fetchArtists });
  const { data: albums } = useQuery({ queryKey: ['admin-albums'], queryFn: () => fetchAlbums(true) });
  const { data: genres } = useQuery({ queryKey: ['genres'], queryFn: fetchGenres });

  const { data: existingMusic } = useQuery({
    queryKey: ['music-detail', id],
    queryFn: () => fetchMusicById(id!),
    enabled: isEdit,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MusicFormValues>({
    resolver: zodResolver(musicSchema),
    defaultValues: {
      availability_status: 'AVAILABLE',
      price: 49,
      duration: '3:30',
      release_date: new Date().toISOString().split('T')[0],
    },
  });

  useEffect(() => {
    if (existingMusic) {
      reset({
        title: existingMusic.title,
        artist_id: existingMusic.artist_id,
        album_id: existingMusic.album_id ?? '',
        genre_id: existingMusic.genre_id,
        price: Number(existingMusic.price),
        duration: existingMusic.duration,
        release_date: existingMusic.release_date ?? '',
        availability_status: existingMusic.availability_status,
      });
    }
  }, [existingMusic, reset]);

  const onSubmit = async (values: MusicFormValues) => {
    setSubmitting(true);
    try {
      let coverPath = existingMusic?.cover_image_path ?? null;
      let previewPath = existingMusic?.preview_file_path ?? null;
      let audioPath = existingMusic?.audio_file_path ?? null;

      if (coverFile) {
        coverPath = await uploadStorageFile('album-covers', coverFile, 'tracks');
      }
      if (previewFile) {
        previewPath = await uploadStorageFile('music-previews', previewFile, 'previews');
      }
      if (fullAudioFile) {
        audioPath = await uploadStorageFile('music-files', fullAudioFile, 'masters');
      }

      if (isEdit && id) {
        await updateMusicRecord(id, {
          title: values.title,
          artist_id: values.artist_id,
          album_id: values.album_id || null,
          genre_id: values.genre_id,
          price: values.price,
          duration: values.duration,
          release_date: values.release_date || null,
          cover_image_path: coverPath,
          preview_file_path: previewPath,
          audio_file_path: audioPath,
          availability_status: values.availability_status as AvailabilityStatus,
        });
        toast.success('Music record updated');
      } else {
        await createMusicRecord({
          title: values.title,
          artist_id: values.artist_id,
          album_id: values.album_id || null,
          genre_id: values.genre_id,
          price: values.price,
          duration: values.duration,
          release_date: values.release_date || null,
          cover_image_path: coverPath,
          preview_file_path: previewPath,
          audio_file_path: audioPath,
          availability_status: values.availability_status as AvailabilityStatus,
        });
        toast.success('New music record added to catalog');
      }

      queryClient.invalidateQueries({ queryKey: ['admin-music-list'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['home-featured-music'] });
      navigate('/admin/music');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save music record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/admin/music" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100">
        <ArrowLeft className="h-4 w-4" /> Back to Music Catalog
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{isEdit ? 'Edit Music Record' : 'Add New Music'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="title">Song Title</Label>
                <Input id="title" placeholder="Midnight Echoes" {...register('title')} />
                {errors.title && <p className="text-xs text-red-400">{errors.title.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="artist_id">Artist</Label>
                <Select id="artist_id" {...register('artist_id')}>
                  <option value="">Select artist...</option>
                  {(artists ?? []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
                {errors.artist_id && <p className="text-xs text-red-400">{errors.artist_id.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="genre_id">Genre</Label>
                <Select id="genre_id" {...register('genre_id')}>
                  <option value="">Select genre...</option>
                  {(genres ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
                {errors.genre_id && <p className="text-xs text-red-400">{errors.genre_id.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="album_id">Album (Optional)</Label>
                <Select id="album_id" {...register('album_id')}>
                  <option value="">Single (No Album)</option>
                  {(albums ?? []).map((al) => (
                    <option key={al.id} value={al.id}>
                      {al.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="price">Price (INR)</Label>
                <Input id="price" type="number" step="0.01" {...register('price')} />
                {errors.price && <p className="text-xs text-red-400">{errors.price.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration</Label>
                <Input id="duration" placeholder="3:45" {...register('duration')} />
                {errors.duration && <p className="text-xs text-red-400">{errors.duration.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="release_date">Release Date</Label>
                <Input id="release_date" type="date" {...register('release_date')} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="availability_status">Availability Status</Label>
                <Select id="availability_status" {...register('availability_status')}>
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="DEACTIVATED">DEACTIVATED</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-zinc-800 pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="coverFile">Cover Artwork (Public)</Label>
                <Input
                  id="coverFile"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                />
                {existingMusic?.cover_image_path && (
                  <p className="truncate text-[11px] text-zinc-500">Current: {existingMusic.cover_image_path}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="previewFile">Preview Clip (Public)</Label>
                <Input
                  id="previewFile"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setPreviewFile(e.target.files?.[0] ?? null)}
                />
                {existingMusic?.preview_file_path && (
                  <p className="truncate text-[11px] text-zinc-500">Current: {existingMusic.preview_file_path}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fullAudioFile">Full Audio File (Private)</Label>
                <Input
                  id="fullAudioFile"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setFullAudioFile(e.target.files?.[0] ?? null)}
                />
                {existingMusic?.audio_file_path && (
                  <p className="truncate text-[11px] text-zinc-500">Current: {existingMusic.audio_file_path}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link to="/admin/music">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isEdit ? 'Save Changes' : 'Create Music Record'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
