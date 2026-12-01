import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  Music,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { fetchAdminDashboardStats, fetchSalesReport } from '@/services/adminService';
import { formatDateTime, formatINR } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: fetchAdminDashboardStats,
  });

  const { data: report } = useQuery({
    queryKey: ['admin-dashboard-report'],
    queryFn: () => fetchSalesReport(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const cards = [
    { label: 'Total Revenue', value: formatINR(stats?.total_revenue ?? 0), icon: DollarSign, accent: 'text-emerald-400' },
    { label: 'Total Customers', value: stats?.total_customers ?? 0, icon: Users, accent: 'text-purple-400' },
    { label: 'Total Music Records', value: stats?.total_music ?? 0, icon: Music, accent: 'text-blue-400' },
    { label: 'Total Orders', value: stats?.total_orders ?? 0, icon: ShoppingBag, accent: 'text-zinc-200' },
    { label: 'Successful Payments', value: stats?.successful_payments ?? 0, icon: CheckCircle2, accent: 'text-emerald-400' },
    { label: 'Pending Orders', value: stats?.pending_orders ?? 0, icon: Clock, accent: 'text-amber-400' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Admin Dashboard</h1>
          <p className="text-sm text-zinc-400">Live PostgreSQL metrics across customers, catalog, orders, and revenue</p>
        </div>
        <Link to="/admin/reports" className="text-sm font-medium text-purple-400 hover:underline">
          View Full Reports & CSV Export →
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{c.label}</p>
                  <p className="mt-2 text-2xl font-bold text-zinc-100">{c.value}</p>
                </div>
                <div className={`rounded-lg bg-zinc-900 p-3 ${c.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily Revenue Trend (INR)</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {report?.daily_revenue && report.daily_revenue.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={report.daily_revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: 8 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#9333ea" fill="#9333ea" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                No revenue transactions recorded in the selected window yet.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Genre-wise Sales Revenue</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {report?.genre_sales && report.genre_sales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.genre_sales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="genre" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: 8 }}
                  />
                  <Bar dataKey="revenue" fill="#a855f7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                No genre sales data yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best Selling & Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-purple-400" /> Best-Selling Music
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.best_selling_music || stats.best_selling_music.length === 0 ? (
              <p className="text-sm text-zinc-500">No track purchases recorded yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {stats.best_selling_music.map((item) => (
                  <div key={item.music_id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-zinc-100">{item.title}</p>
                      <p className="text-xs text-zinc-400">
                        {item.artist_name} · {item.genre_name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-zinc-100">{item.sales_count} sold</p>
                      <p className="text-xs text-emerald-400">{formatINR(item.estimated_revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recent_transactions || stats.recent_transactions.length === 0 ? (
              <p className="text-sm text-zinc-500">No transactions yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {stats.recent_transactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="min-w-0 pr-3">
                      <p className="truncate font-medium text-zinc-100">
                        {tx.customer_name || tx.customer_email}
                      </p>
                      <p className="truncate font-mono text-xs text-zinc-500">
                        {tx.transaction_reference} · {formatDateTime(tx.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold">{formatINR(tx.amount)}</span>
                      <Badge variant={tx.payment_status === 'SUCCESS' ? 'success' : 'destructive'}>
                        {tx.payment_status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
