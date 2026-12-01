import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { fetchSalesReport } from '@/services/adminService';
import { exportToCsv, formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminReportsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-sales-report', startDate, endDate],
    queryFn: () => fetchSalesReport(startDate || undefined, endDate || undefined),
  });

  const handleExportCsv = () => {
    if (!report?.detailed_rows?.length) return;
    exportToCsv(
      `musicvault-sales-report-${new Date().toISOString().split('T')[0]}.csv`,
      report.detailed_rows as unknown as Record<string, unknown>[]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Sales Reports & Analytics</h1>
          <p className="text-sm text-zinc-400">
            Revenue reports, genre-wise sales statistics, and CSV report export
          </p>
        </div>

        <Button onClick={handleExportCsv} disabled={!report?.detailed_rows?.length}>
          <Download className="h-4 w-4" /> Export CSV Report
        </Button>
      </div>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        {(startDate || endDate) && (
          <Button
            variant="outline"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
          >
            Reset Range
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-400">Total Revenue</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {formatINR(report?.summary.total_revenue ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-400">Total Orders</p>
                <p className="mt-1 text-2xl font-bold text-zinc-100">
                  {report?.summary.total_orders ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-400">Paid Orders</p>
                <p className="mt-1 text-2xl font-bold text-purple-400">
                  {report?.summary.paid_orders ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-400">Failed Payments</p>
                <p className="mt-1 text-2xl font-bold text-red-400">
                  {report?.summary.failed_payments ?? 0}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Genre-wise Units Sold</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.genre_sales ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="genre" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: 8 }}
                    />
                    <Bar dataKey="units_sold" fill="#9333ea" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Genre Sales Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-zinc-800 text-sm">
                  {(report?.genre_sales ?? []).map((g) => (
                    <div key={g.genre} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-zinc-200">{g.genre}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-zinc-400">{g.units_sold} tracks</span>
                        <span className="font-semibold text-emerald-400 min-w-[85px] text-right">
                          {formatINR(g.revenue)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Order & Payment Report Rows</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Order Status</th>
                      <th className="px-4 py-3">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {(report?.detailed_rows ?? []).map((row, idx) => (
                      <tr key={`${row.order_id}-${idx}`}>
                        <td className="px-4 py-3 font-mono text-xs">#{row.order_id.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-xs text-zinc-400">{formatDateTime(row.order_date)}</td>
                        <td className="px-4 py-3">{row.customer_name || row.customer_email}</td>
                        <td className="px-4 py-3 font-semibold">{formatINR(row.total_amount)}</td>
                        <td className="px-4 py-3">
                          <Badge variant={row.order_status === 'PAID' || row.order_status === 'COMPLETED' ? 'success' : 'secondary'}>
                            {row.order_status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-400">
                          {row.payment_status ? `${row.payment_status} (${row.payment_method})` : 'Unpaid'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
