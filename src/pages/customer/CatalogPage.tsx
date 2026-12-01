import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, FilterX, Music2, Search } from 'lucide-react';
import { fetchGenres, fetchMusicCatalog, type MusicSearchParams } from '@/services/musicService';
import { useDebounce } from '@/hooks/useDebounce';
import { useCart } from '@/hooks/useCart';
import { MusicCard } from '@/components/music/MusicCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function CatalogPage({ initialQuery = '' }: { initialQuery?: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || initialQuery);
  const [genreId, setGenreId] = useState(searchParams.get('genre') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<MusicSearchParams['sortBy']>('newest');
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(query, 350);
  const { addItem, isAdding } = useCart();

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const gParam = searchParams.get('genre') || '';
    if (qParam !== query && initialQuery === '') {
      // Keep URL query synchronized when navigating from header search
      if (qParam) setQuery(qParam);
    }
    if (gParam) setGenreId(gParam);
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, genreId, minPrice, maxPrice, sortBy]);

  const { data: genres } = useQuery({
    queryKey: ['genres'],
    queryFn: fetchGenres,
  });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['catalog', debouncedQuery, genreId, minPrice, maxPrice, sortBy, page],
    queryFn: () =>
      fetchMusicCatalog({
        query: debouncedQuery,
        genreId: genreId || undefined,
        minPrice: minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
        sortBy,
        page,
        pageSize: 12,
      }),
  });

  const clearFilters = () => {
    setQuery('');
    setGenreId('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Music Catalog</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Browse, search, and filter digital tracks powered by PostgreSQL queries
          </p>
        </div>
        {data && (
          <span className="text-xs text-zinc-400">
            Showing {data.items.length} of {data.total} tracks {isFetching ? '· Updating...' : ''}
          </span>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search song, artist, or album..."
            className="pl-9"
          />
        </div>

        <Select value={genreId} onChange={(e) => setGenreId(e.target.value)} aria-label="Filter by genre">
          <option value="">All Genres</option>
          {(genres ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>

        <Input
          type="number"
          min={0}
          placeholder="Min ₹"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          aria-label="Minimum price"
        />

        <Input
          type="number"
          min={0}
          placeholder="Max ₹"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          aria-label="Maximum price"
        />

        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as MusicSearchParams['sortBy'])}
          aria-label="Sort music"
        >
          <option value="newest">Recently Added</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="title_asc">Title: A to Z</option>
          <option value="title_desc">Title: Z to A</option>
        </Select>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-14 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-zinc-400">
            <Music2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-zinc-100">No matching music found</h3>
            <p className="text-sm text-zinc-400">
              Try adjusting your search query, genre filter, or price range.
            </p>
          </div>
          <Button variant="outline" onClick={clearFilters}>
            <FilterX className="h-4 w-4" /> Clear Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.items.map((track) => (
              <MusicCard
                key={track.id}
                music={track}
                onAddToCart={(id) => addItem({ musicId: id })}
                isAdding={isAdding}
              />
            ))}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <span className="text-sm text-zinc-400">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page >= data.totalPages}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
