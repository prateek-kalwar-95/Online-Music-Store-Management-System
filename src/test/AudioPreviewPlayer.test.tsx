import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AudioPreviewPlayer } from '@/components/music/AudioPreviewPlayer';
import { usePlayerStore } from '@/stores/playerStore';

describe('AudioPreviewPlayer', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentTrack: null,
      isPlaying: false,
      volume: 0.8,
      currentTime: 0,
      duration: 0,
    });
  });

  it('renders preview player controls when a track is loaded and closes on stop', () => {
    usePlayerStore.setState({
      currentTrack: {
        id: 't1',
        title: 'Midnight Rooftop',
        artistName: 'Aria Sen',
        coverUrl: null,
        previewUrl: 'https://example.com/preview.wav',
        duration: '3:42',
      },
      isPlaying: false,
    });

    render(<AudioPreviewPlayer />);
    expect(screen.getByTestId('audio-preview-player')).toBeInTheDocument();
    expect(screen.getByText('Midnight Rooftop')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /close player/i });
    fireEvent.click(closeBtn);
    expect(screen.queryByTestId('audio-preview-player')).not.toBeInTheDocument();
  });
});
