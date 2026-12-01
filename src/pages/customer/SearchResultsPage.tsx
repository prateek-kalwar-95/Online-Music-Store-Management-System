import { useSearchParams } from 'react-router-dom';
import { CatalogPage } from './CatalogPage';

export function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  return <CatalogPage key={initialQuery} initialQuery={initialQuery} />;
}
