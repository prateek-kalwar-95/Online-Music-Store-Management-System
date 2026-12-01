import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, Library, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function PaymentSuccessPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref');

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="border-emerald-500/30 bg-zinc-950 text-center">
        <CardContent className="p-8 space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-zinc-100">Payment Confirmed!</h1>
            <p className="text-sm text-zinc-400">
              Your simulated payment was verified by the backend and your purchased music entitlements are now active.
            </p>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-left text-xs space-y-1.5 font-mono text-zinc-300">
            <div>
              <span className="text-zinc-500">Order ID: </span>
              <span>{orderId}</span>
            </div>
            {ref && (
              <div>
                <span className="text-zinc-500">Transaction Ref: </span>
                <span className="text-emerald-400">{ref}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to="/library" className="flex-1">
              <Button className="w-full">
                <Download className="h-4 w-4" />
                Go to Purchased Library
              </Button>
            </Link>
            <Link to={`/orders/${orderId}`} className="flex-1">
              <Button variant="outline" className="w-full">
                <Receipt className="h-4 w-4" />
                View Order Details
              </Button>
            </Link>
          </div>

          <Link to="/catalog" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
            <Library className="h-3.5 w-3.5" /> Continue Browsing Catalog
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
