import { Link } from 'react-router-dom';
import { Disc3 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <Disc3 className="h-12 w-12 text-purple-400" />
      <h1 className="text-4xl font-extrabold text-zinc-100">404</h1>
      <p className="text-sm text-zinc-400">The page you are looking for does not exist in MusicVault.</p>
      <Link to="/">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}
