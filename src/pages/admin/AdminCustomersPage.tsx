import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Search, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { fetchAllCustomers, updateCustomerStatus } from '@/services/adminService';
import type { AccountStatus, Profile } from '@/types/database';
import { formatDate } from '@/utils/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<{
    user: Profile;
    nextStatus: AccountStatus;
  } | null>(null);
  const queryClient = useQueryClient();

  const { data: profiles, isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: fetchAllCustomers,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AccountStatus }) =>
      updateCustomerStatus(id, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      toast.success(`Account "${updated.email}" set to ${updated.account_status}`);
      setConfirmTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = (profiles ?? []).filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.email.toLowerCase().includes(q) ||
      (p.full_name || '').toLowerCase().includes(q) ||
      (p.username || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Customer Management</h1>
        <p className="text-sm text-zinc-400">
          View registered users and activate or disable customer accounts via protected RPC
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers by name, email, or username..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-100">{user.full_name || '—'}</div>
                    <div className="text-xs text-zinc-400">{user.email}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{user.username || '—'}</td>
                  <td className="px-4 py-3 text-zinc-400">{user.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                      {user.role === 'ADMIN' && <ShieldCheck className="h-3 w-3 mr-1" />}
                      {user.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.account_status === 'ACTIVE' ? 'success' : 'destructive'}>
                      {user.account_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    {user.role !== 'ADMIN' && (
                      <Button
                        size="sm"
                        variant={user.account_status === 'ACTIVE' ? 'destructive' : 'outline'}
                        onClick={() =>
                          setConfirmTarget({
                            user,
                            nextStatus: user.account_status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                          })
                        }
                      >
                        {user.account_status === 'ACTIVE' ? (
                          <>
                            <UserX className="h-3.5 w-3.5" /> Disable
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activate
                          </>
                        )}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.nextStatus === 'DISABLED' ? 'Disable Customer Account' : 'Activate Customer Account'
        }
        description={
          confirmTarget?.nextStatus === 'DISABLED'
            ? `Disabling ${confirmTarget?.user.email} immediately prevents them from placing orders, using cart, or downloading music.`
            : `Re-activating ${confirmTarget?.user.email} restores full customer access.`
        }
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmTarget(null)}>Cancel</Button>
          <Button
            variant={confirmTarget?.nextStatus === 'DISABLED' ? 'destructive' : 'default'}
            onClick={() =>
              confirmTarget &&
              statusMutation.mutate({
                id: confirmTarget.user.id,
                status: confirmTarget.nextStatus,
              })
            }
            disabled={statusMutation.isPending}
          >
            Confirm
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
