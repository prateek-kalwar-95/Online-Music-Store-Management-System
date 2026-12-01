import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAllPaymentsAdmin } from '@/services/adminService';
import { formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data: payments, isLoading } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: fetchAllPaymentsAdmin,
  });

  const filtered = (payments ?? []).filter(
    (p) => !statusFilter || p.payment_status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Payment Transactions</h1>
          <p className="text-sm text-zinc-400">
            Audit trail of all simulated gateway transactions
          </p>
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="sm:w-48"
        >
          <option value="">All Statuses</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="FAILED">FAILED</option>
          <option value="PENDING">PENDING</option>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Transaction Ref</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-200">{tx.transaction_reference}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-400">
                    #{tx.order_id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-zinc-100">{tx.order?.profile?.full_name || '—'}</div>
                    <div className="text-xs text-zinc-500">{tx.order?.profile?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{tx.payment_method}</td>
                  <td className="px-4 py-3 font-semibold text-zinc-100">{formatINR(tx.amount)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        tx.payment_status === 'SUCCESS'
                          ? 'success'
                          : tx.payment_status === 'PENDING'
                          ? 'warning'
                          : 'destructive'
                      }
                    >
                      {tx.payment_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{formatDateTime(tx.created_at)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No transactions found.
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
