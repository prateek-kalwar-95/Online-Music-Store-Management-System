import { Link, useParams, useSearchParams } from 'react-router-dom';
import { RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function PaymentFailurePage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref');

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="border-red-500/30 bg-zinc-950 text-center">
        <CardContent className="p-8 space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15 text-red-400">
            <XCircle className="h-9 w-9" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-zinc-100">Simulated Payment Failed</h1>
            <p className="text-sm text-zinc-400">
              The simulated transaction was declined. No purchase entitlements were granted, and your order remains unpaid.
            </p>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-left text-xs space-y-1.5 font-mono text-zinc-300">
            <div>
              <span className="text-zinc-500">Order ID: </span>
              <span>{orderId}</span>
            </div>
            {ref && (
              <div>
                <span className="text-zinc-500">Attempt Ref: </span>
                <span className="text-red-400">{ref}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to={`/payment/${orderId}`} className="flex-1">
              <Button className="w-full">
                <RefreshCw className="h-4 w-4" />
                Retry Payment
              </Button>
            </Link>
            <Link to="/orders" className="flex-1">
              <Button variant="outline" className="w-full">
                View Order History
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
