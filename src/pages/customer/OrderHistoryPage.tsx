import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CreditCard, Eye, Package, XCircle } from 'lucide-react';
import { cancelOwnOrder, fetchCustomerOrders } from '@/services/orderService';
import { formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function orderStatusVariant(status: string) {
  switch (status) {
    case 'PAID':
    case 'COMPLETED':
      return 'success' as const;
    case 'PENDING_PAYMENT':
      return 'warning' as const;
    case 'PAYMENT_FAILED':
    case 'CANCELLED':
      return 'destructive' as const;
    default:
      return 'secondary' as const;
  }
}

export function OrderHistoryPage() {
  const queryClient = useQueryClient();
  const { data: orders, isLoading } = useQuery({
    queryKey: ['customer-orders'],
    queryFn: fetchCustomerOrders,
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: string) => cancelOwnOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-orders'] });
      toast.success('Order cancelled');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Order History</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Track all your digital music purchases and payment transactions
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-zinc-400">
            <Package className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">No orders yet</h2>
            <p className="text-sm text-zinc-400">Your completed and pending orders will appear here.</p>
          </div>
          <Link to="/catalog">
            <Button>Explore Music Catalog</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isPayable =
              order.order_status === 'PENDING_PAYMENT' ||
              order.order_status === 'PAYMENT_FAILED';
            return (
              <Card key={order.id} className="overflow-hidden">
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-zinc-400">
                        Order #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <Badge variant={orderStatusVariant(order.order_status)}>
                        {order.order_status}
                      </Badge>
                    </div>
                    <p className="text-sm text-zinc-300">
                      {(order.order_items ?? []).map((i) => `${i.item_title} (×${i.quantity})`).join(', ')}
                    </p>
                    <p className="text-xs text-zinc-500">Placed on {formatDateTime(order.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-left sm:text-right mr-2">
                      <p className="text-xs text-zinc-500">Total</p>
                      <p className="text-lg font-bold text-zinc-100">{formatINR(order.total_amount)}</p>
                    </div>

                    {isPayable && (
                      <>
                        <Link to={`/payment/${order.id}`}>
                          <Button size="sm">
                            <CreditCard className="h-3.5 w-3.5" /> Pay Now
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => cancelMutation.mutate(order.id)}
                          disabled={cancelMutation.isPending}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </Button>
                      </>
                    )}

                    <Link to={`/orders/${order.id}`}>
                      <Button size="sm" variant="outline">
                        <Eye className="h-3.5 w-3.5" /> Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
