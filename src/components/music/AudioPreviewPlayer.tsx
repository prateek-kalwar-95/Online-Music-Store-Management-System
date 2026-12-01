import { useEffect, useRef } from 'react';
import { Pause, Play, Volume2, VolumeX, X, Music2 } from 'lucide-react';
import { usePlayerStore } from '@/stores/playerStore';

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioPreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const {
    currentTrack,
    isPlaying,
    volume,
    currentTime,
    duration,
    togglePlay,
    setPlaying,
    setVolume,
    setProgress,
    stop,
  } = usePlayerStore();

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.previewUrl) return;

    if (audio.src !== currentTrack.previewUrl) {
      audio.src = currentTrack.previewUrl;
      audio.load();
    }

    audio.volume = volume;
    if (isPlaying) {
      audio.play().catch(() => {
        setPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, setPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  if (!currentTrack) {
    return <audio ref={audioRef} className="hidden" />;
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md px-4 py-3 shadow-2xl"
      data-testid="audio-preview-player"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setProgress(el.currentTime, el.duration || 0);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setProgress(el.currentTime, el.duration || 0);
        }}
        onEnded={() => setPlaying(false)}
      />

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        {/* Track Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none md:w-72">
          {currentTrack.coverUrl ? (
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="h-11 w-11 rounded-md object-cover border border-zinc-800 shrink-0"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-zinc-900 border border-zinc-800 shrink-0">
              <Music2 className="h-5 w-5 text-purple-400" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-100">{currentTrack.title}</p>
            <p className="truncate text-xs text-zinc-400">
              {currentTrack.artistName} · <span className="text-purple-400">Preview Clip</span>
            </p>
          </div>
        </div>

        {/* Play/Pause & Progress */}
        <div className="flex flex-1 flex-col items-center gap-1.5 max-w-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-600 text-white hover:bg-purple-500 transition-colors"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
          </div>

          <div className="flex w-full items-center gap-2 text-[11px] font-mono text-zinc-400">
            <span className="w-9 text-right">{formatSeconds(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              aria-label="Seek preview"
              onChange={(e) => {
                const next = Number(e.target.value);
                if (audioRef.current) {
                  audioRef.current.currentTime = next;
                }
                setProgress(next, duration);
              }}
              style={{
                background: `linear-gradient(to right, #9333ea ${progressPct}%, #27272a ${progressPct}%)`,
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg accent-purple-500"
            />
            <span className="w-9">{formatSeconds(duration)}</span>
          </div>
        </div>

        {/* Volume & Close */}
        <div className="hidden sm:flex items-center gap-3 w-44 justify-end">
          <button
            type="button"
            onClick={() => setVolume(volume > 0 ? 0 : 0.8)}
            className="text-zinc-400 hover:text-zinc-100"
            aria-label={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Volume"
            onChange={(e) => setVolume(Number(e.target.value))}
            className="h-1.5 w-20 cursor-pointer accent-purple-500"
          />
          <button
            type="button"
            onClick={stop}
            className="ml-1 rounded-md p-1 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
            aria-label="Close player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
