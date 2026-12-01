import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Disc, Headphones, Search, Sparkles } from 'lucide-react';
import { fetchAlbums, fetchGenres, fetchMusicCatalog } from '@/services/musicService';
import { useCart } from '@/hooks/useCart';
import { formatINR, getPublicStorageUrl } from '@/utils/format';
import { MusicCard } from '@/components/music/MusicCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function HomePage() {
  const [heroSearch, setHeroSearch] = useState('');
  const navigate = useNavigate();
  const { addItem, isAdding } = useCart();

  const { data: featuredData, isLoading: loadingFeatured } = useQuery({
    queryKey: ['home-featured-music'],
    queryFn: () => fetchMusicCatalog({ page: 1, pageSize: 8, sortBy: 'newest' }),
  });

  const { data: genres, isLoading: loadingGenres } = useQuery({
    queryKey: ['genres'],
    queryFn: fetchGenres,
  });

  const { data: albums, isLoading: loadingAlbums } = useQuery({
    queryKey: ['home-albums'],
    queryFn: () => fetchAlbums(false),
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const featuredTracks = featuredData?.items.slice(0, 4) ?? [];
  const recentTracks = featuredData?.items.slice(4, 8) ?? [];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-300">
              <Sparkles className="h-3.5 w-3.5" />
              Lossless & High-Quality Digital Music Store
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-5xl lg:text-6xl">
              Own the sound you love on <span className="text-purple-400">MusicVault</span>.
            </h1>
            <p className="text-base text-zinc-400 sm:text-lg max-w-2xl">
              Discover curated tracks and full albums across Pop, Rock, Jazz, Classical, Electronic, and Instrumental. Preview before you buy, check out seamlessly, and download permanently to your library.
            </p>

            <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3 pt-2 max-w-xl">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search songs, artists, or albums..."
                  className="h-11 w-full rounded-lg border border-zinc-800 bg-zinc-900/90 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Explore Music
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Headphones className="h-4 w-4 text-purple-400" /> Instant Audio Previews
              </span>
              <span className="flex items-center gap-1.5">
                <Disc className="h-4 w-4 text-purple-400" /> Individual Songs & Full Albums
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Music */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Featured Music</h2>
            <p className="text-sm text-zinc-400">Handpicked tracks ready to preview and purchase</p>
          </div>
          <Link to="/catalog" className="inline-flex items-center gap-1 text-sm font-medium text-purple-400 hover:text-purple-300">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingFeatured ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-xl" />
            ))}
          </div>
        ) : featuredTracks.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-10 text-center text-zinc-400">
            No music available in catalog yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTracks.map((track) => (
              <MusicCard
                key={track.id}
                music={track}
                onAddToCart={(id) => addItem({ musicId: id })}
                isAdding={isAdding}
              />
            ))}
          </div>
        )}
      </section>

      {/* Browse by Genre */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Browse by Genre</h2>
          <p className="text-sm text-zinc-400">Jump straight into your preferred musical style</p>
        </div>

        {loadingGenres ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {(genres ?? []).map((genre) => (
              <Link
                key={genre.id}
                to={`/catalog?genre=${genre.id}`}
                className="group rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition-all hover:border-purple-500/50 hover:bg-zinc-900"
              >
                <p className="font-semibold text-zinc-100 group-hover:text-purple-400 transition-colors">
                  {genre.name}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-500">
                  {genre.description || `Explore ${genre.name} tracks`}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Albums */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Popular Albums</h2>
            <p className="text-sm text-zinc-400">Purchase full albums to unlock every included track</p>
          </div>
          <Link to="/catalog" className="inline-flex items-center gap-1 text-sm font-medium text-purple-400 hover:text-purple-300">
            Browse catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingAlbums ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(albums ?? []).slice(0, 4).map((album) => {
              const cover = getPublicStorageUrl('album-covers', album.cover_image_path);
              return (
                <Link
                  key={album.id}
                  to={`/albums/${album.id}`}
                  className="group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 transition-all hover:border-purple-500/40 hover:bg-zinc-900/50"
                >
                  <div className="aspect-square bg-zinc-900 overflow-hidden">
                    {cover ? (
                      <img
                        src={cover}
                        alt={album.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Disc className="h-12 w-12 text-zinc-700" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="truncate font-semibold text-zinc-100 group-hover:text-purple-400">
                      {album.title}
                    </h3>
                    <p className="truncate text-sm text-zinc-400 mt-0.5">{album.artist?.name}</p>
                    <p className="mt-2 text-sm font-bold text-purple-300">{formatINR(album.price)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Added */}
      {recentTracks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Recently Added</h2>
            <p className="text-sm text-zinc-400">Latest additions to the MusicVault store</p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentTracks.map((track) => (
              <MusicCard
                key={track.id}
                music={track}
                onAddToCart={(id) => addItem({ musicId: id })}
                isAdding={isAdding}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
