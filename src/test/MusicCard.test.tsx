import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MusicCard } from '@/components/music/MusicCard';
import type { Music } from '@/types/database';

const mockMusic: Music = {
  id: '11111111-1111-1111-1111-111111111111',
  title: 'Neon Velvet',
  artist_id: '22222222-2222-2222-2222-222222222222',
  album_id: null,
  genre_id: '33333333-3333-3333-3333-333333333333',
  price: 79,
  duration: '3:24',
  release_date: '2026-01-15',
  cover_image_path: null,
  preview_file_path: 'previews/track-1-preview.wav',
  audio_file_path: 'masters/track-1-full.wav',
  availability_status: 'AVAILABLE',
  created_at: '2026-01-15T00:00:00Z',
  updated_at: '2026-01-15T00:00:00Z',
  artist: {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Aria Sen',
    biography: null,
    image_path: null,
    created_at: '2026-01-15T00:00:00Z',
  },
  genre: {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Pop',
    description: null,
  },
};

describe('MusicCard', () => {
  it('displays song title, artist, genre, INR price, and triggers add to cart', () => {
    const onAdd = vi.fn();
    render(
      <MemoryRouter>
        <MusicCard music={mockMusic} onAddToCart={onAdd} />
      </MemoryRouter>
    );

    expect(screen.getByText('Neon Velvet')).toBeInTheDocument();
    expect(screen.getByText('Aria Sen')).toBeInTheDocument();
    expect(screen.getByText('Pop')).toBeInTheDocument();
    expect(screen.getByText('₹79.00')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /add/i });
    fireEvent.click(addBtn);
    expect(onAdd).toHaveBeenCalledWith(mockMusic.id);
  });
});
