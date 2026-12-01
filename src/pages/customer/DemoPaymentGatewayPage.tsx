import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle, CreditCard, Loader2, XCircle } from 'lucide-react';
import { fetchOrderById } from '@/services/orderService';
import { processSimulatedPayment } from '@/services/paymentService';
import { formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const PAYMENT_METHODS = [
  { id: 'SIMULATED_UPI', label: 'Simulated UPI (PhonePe / GPay Demo)' },
  { id: 'SIMULATED_CARD', label: 'Simulated Debit / Credit Card' },
  { id: 'SIMULATED_NETBANKING', label: 'Simulated NetBanking' },
];

export function DemoPaymentGatewayPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [method, setMethod] = useState('SIMULATED_UPI');
  const [processing, setProcessing] = useState<'SUCCESS' | 'FAILED' | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrderById(orderId!),
    enabled: Boolean(orderId),
  });

  const handleSimulate = async (outcome: 'SUCCESS' | 'FAILED') => {
    if (!orderId) return;
    setProcessing(outcome);
    try {
      const result = await processSimulatedPayment({
        order_id: orderId,
        payment_method: method,
        outcome,
      });

      await queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      await queryClient.invalidateQueries({ queryKey: ['customer-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['purchased-library'] });

      if (result.payment_status === 'SUCCESS') {
        toast.success('Simulated payment succeeded! Music unlocked in your library.');
        navigate(`/payment-success/${orderId}?ref=${encodeURIComponent(result.transaction_reference)}`);
      } else {
        toast.error('Simulated payment failed.');
        navigate(`/payment-failure/${orderId}?ref=${encodeURIComponent(result.transaction_reference)}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setProcessing(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Order Not Found</h1>
        <Link to="/orders">
          <Button variant="outline">View My Orders</Button>
        </Link>
      </div>
    );
  }

  const alreadyPaid = order.order_status === 'PAID' || order.order_status === 'COMPLETED';

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 space-y-6">
      {/* Clear Academic Prototype Notice */}
      <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
        <div>
          <p className="font-bold">Demo Payment Gateway — No Real Money Involved</p>
          <p className="text-xs text-amber-300/90">
            Academic prototype payment simulator executed securely via the Supabase <code className="text-amber-100">process-payment</code> Edge Function. Do not enter real banking or card information.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-purple-400" />
                Complete Simulated Payment
              </CardTitle>
              <CardDescription className="mt-1 font-mono text-xs">
                Order ID: {order.id}
              </CardDescription>
            </div>
            <Badge
              variant={
                alreadyPaid
                  ? 'success'
                  : order.order_status === 'PAYMENT_FAILED'
                  ? 'destructive'
                  : 'warning'
              }
            >
              {order.order_status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Order Details */}
          <div className="rounded-lg border border-zinc-800 divide-y divide-zinc-800">
            {(order.order_items ?? []).map((item) => (
              <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-zinc-200">
                  {item.item_title} × {item.quantity}
                </span>
                <span className="font-medium text-zinc-100">{formatINR(item.subtotal)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between bg-zinc-900/70 px-4 py-3">
              <span className="font-semibold text-zinc-200">Total Amount</span>
              <span className="text-xl font-bold text-purple-300">{formatINR(order.total_amount)}</span>
            </div>
          </div>

          {alreadyPaid ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-4 text-center space-y-3">
              <p className="text-sm text-emerald-300">
                This order has already been paid. Duplicate payments are blocked by the backend.
              </p>
              <Link to="/library">
                <Button>Open Purchased Library</Button>
              </Link>
            </div>
          ) : order.order_status === 'CANCELLED' ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 text-center space-y-3">
              <p className="text-sm text-zinc-400">This order was cancelled and cannot be paid.</p>
              <Link to="/catalog">
                <Button variant="outline">Browse Music</Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Payment Method Selection */}
              <div className="space-y-2.5">
                <p className="text-sm font-medium text-zinc-300">Select Simulated Payment Method</p>
                <div className="grid grid-cols-1 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                        method === m.id
                          ? 'border-purple-500 bg-purple-500/10 text-zinc-100'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={m.id}
                        checked={method === m.id}
                        onChange={(e) => setMethod(e.target.value)}
                        className="accent-purple-500"
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <Button
                  size="lg"
                  onClick={() => handleSimulate('SUCCESS')}
                  disabled={processing !== null}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  {processing === 'SUCCESS' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  Simulate Successful Payment
                </Button>

                <Button
                  size="lg"
                  variant="destructive"
                  onClick={() => handleSimulate('FAILED')}
                  disabled={processing !== null}
                >
                  {processing === 'FAILED' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  Simulate Failed Payment
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
