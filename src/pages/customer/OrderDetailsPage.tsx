import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CreditCard, Library } from 'lucide-react';
import { fetchOrderById } from '@/services/orderService';
import { formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrderById(orderId!),
    enabled: Boolean(orderId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Order Not Found</h1>
        <Link to="/orders">
          <Button variant="outline">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const isPaid = order.order_status === 'PAID' || order.order_status === 'COMPLETED';
  const isPayable =
    order.order_status === 'PENDING_PAYMENT' || order.order_status === 'PAYMENT_FAILED';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100">
        <ArrowLeft className="h-4 w-4" /> Back to Order History
      </Link>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800">
          <div>
            <CardTitle>Order Details</CardTitle>
            <p className="font-mono text-xs text-zinc-400 mt-1">ID: {order.id}</p>
            <p className="text-xs text-zinc-500 mt-0.5">Created: {formatDateTime(order.created_at)}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={isPaid ? 'success' : isPayable ? 'warning' : 'destructive'}>
              {order.order_status}
            </Badge>
            {isPayable && (
              <Link to={`/payment/${order.id}`}>
                <Button size="sm">
                  <CreditCard className="h-4 w-4" /> Complete Payment
                </Button>
              </Link>
            )}
            {isPaid && (
              <Link to="/library">
                <Button size="sm">
                  <Library className="h-4 w-4" /> Open Library
                </Button>
              </Link>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-zinc-300 mb-3">Purchased Items</h3>
            <div className="rounded-lg border border-zinc-800 divide-y divide-zinc-800">
              {(order.order_items ?? []).map((item) => (
                <div key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-zinc-100">{item.item_title}</p>
                    <p className="text-xs text-zinc-400">
                      Qty: {item.quantity} × {formatINR(item.unit_price)}
                    </p>
                  </div>
                  <span className="font-semibold text-zinc-100">{formatINR(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between bg-zinc-900/60 px-4 py-3 font-bold">
                <span>Order Total</span>
                <span className="text-purple-300">{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-300 mb-3">Payment Transactions</h3>
            {!order.payments || order.payments.length === 0 ? (
              <p className="text-sm text-zinc-500">No payment attempts recorded yet.</p>
            ) : (
              <div className="rounded-lg border border-zinc-800 divide-y divide-zinc-800">
                {order.payments.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                    <div>
                      <p className="font-mono text-xs text-zinc-200">{p.transaction_reference}</p>
                      <p className="text-xs text-zinc-500">
                        {p.payment_method} · {formatDateTime(p.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatINR(p.amount)}</span>
                      <Badge variant={p.payment_status === 'SUCCESS' ? 'success' : 'destructive'}>
                        {p.payment_status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
