import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';
import { adminUpdateOrderStatus, fetchAllOrdersAdmin } from '@/services/adminService';
import type { OrderStatus } from '@/types/database';
import { formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: fetchAllOrdersAdmin,
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      adminUpdateOrderStatus(orderId, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      toast.success(`Order status updated to ${updated.order_status}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = (orders ?? []).filter(
    (o) => !statusFilter || o.order_status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Order Management</h1>
          <p className="text-sm text-zinc-400">
            Monitor customer orders. Unpaid orders cannot be manually marked as paid outside the payment gateway.
          </p>
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="sm:w-52"
        >
          <option value="">All Statuses</option>
          <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
          <option value="PAID">PAID</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="PAYMENT_FAILED">PAYMENT_FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-100">{order.profile?.full_name || 'Customer'}</div>
                    <div className="text-xs text-zinc-500">{order.profile?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-300 max-w-xs truncate">
                    {(order.order_items ?? []).map((i) => `${i.item_title} ×${i.quantity}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(order.total_amount)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        order.order_status === 'PAID' || order.order_status === 'COMPLETED'
                          ? 'success'
                          : order.order_status === 'PENDING_PAYMENT'
                          ? 'warning'
                          : 'destructive'
                      }
                    >
                      {order.order_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{formatDateTime(order.created_at)}</td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {order.order_status === 'PAID' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          statusMutation.mutate({ orderId: order.id, status: 'COMPLETED' })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                      </Button>
                    )}
                    {order.order_status === 'PENDING_PAYMENT' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          statusMutation.mutate({ orderId: order.id, status: 'CANCELLED' })
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
