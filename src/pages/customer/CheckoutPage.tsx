import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useCart, CART_QUERY_KEY } from '@/hooks/useCart';
import { createOrderFromCart } from '@/services/orderService';
import { formatINR } from '@/utils/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function CheckoutPage() {
  const { cart, isLoading } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stable idempotency key per checkout session to prevent duplicate orders
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const handleConfirmOrder = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await createOrderFromCart(idempotencyKey);
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      toast.success('Order created! Proceeding to simulated payment gateway.');
      navigate(`/payment/${result.order_id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create order';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Order Review & Checkout</h1>
        <p className="text-sm text-zinc-400 mt-1">
          DFD Process 0.5 — Validate Order, Calculate Authoritative Total & Confirm
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Order Validation Rejected</p>
            <p className="text-red-300 mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <CardDescription>
            Prices are verified directly in PostgreSQL during atomic order creation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <p className="text-sm text-zinc-400">Loading cart details...</p>
          ) : cart.items.length === 0 ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6 text-center space-y-3">
              <p className="text-sm text-zinc-300">
                Your shopping cart is empty. Placing an order requires at least one available item.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={handleConfirmOrder} variant="destructive" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Attempt Empty Checkout (Test Validation)
                </Button>
                <Link to="/catalog">
                  <Button variant="outline">Browse Catalog</Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
                {cart.items.map((item) => (
                  <div key={item.cart_item_id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-zinc-100">
                        {item.title}{' '}
                        <span className="text-xs text-purple-400">({item.item_type})</span>
                      </p>
                      <p className="text-xs text-zinc-400">
                        {item.artist_name} · Qty {item.quantity} × {formatINR(item.unit_price)}
                      </p>
                    </div>
                    <span className="font-semibold text-zinc-100">{formatINR(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-4 py-3">
                <span className="text-sm font-medium text-zinc-300">Total Payable Amount</span>
                <span className="text-2xl font-bold text-purple-300">{formatINR(cart.total_amount)}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  Atomic transaction protected by idempotency key <code className="text-zinc-300">{idempotencyKey.slice(0, 8)}</code>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                <Link to="/cart">
                  <Button variant="outline" className="w-full sm:w-auto">
                    Back to Cart
                  </Button>
                </Link>
                <Button
                  size="lg"
                  onClick={handleConfirmOrder}
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Confirm Order & Proceed to Payment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
