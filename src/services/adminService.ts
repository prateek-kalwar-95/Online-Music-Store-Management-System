import { supabase } from '@/lib/supabase';
import type {
  AccountStatus,
  AdminDashboardStats,
  Order,
  OrderStatus,
  Payment,
  Profile,
  SalesReportData,
} from '@/types/database';

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  const { data, error } = await supabase.rpc('get_admin_dashboard_stats');
  if (error) throw new Error(error.message);
  return data as AdminDashboardStats;
}

export async function fetchSalesReport(
  startDate?: string,
  endDate?: string
): Promise<SalesReportData> {
  const { data, error } = await supabase.rpc('get_sales_report', {
    p_start_date: startDate || null,
    p_end_date: endDate || null,
  });
  if (error) throw new Error(error.message);
  return data as SalesReportData;
}

export async function fetchAllCustomers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Profile[];
}

export async function updateCustomerStatus(
  customerId: string,
  accountStatus: AccountStatus
): Promise<Profile> {
  const { data, error } = await supabase.rpc('update_customer_status', {
    p_customer_id: customerId,
    p_account_status: accountStatus,
  });
  if (error) throw new Error(error.message);
  return data as Profile;
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      profile:profiles(*),
      order_items(*),
      payments(*)
    `
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}

export async function adminUpdateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
): Promise<Order> {
  const { data, error } = await supabase.rpc('admin_update_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  });
  if (error) throw new Error(error.message);
  return data as Order;
}

export async function fetchAllPaymentsAdmin(): Promise<
  Array<Payment & { order?: { id: string; customer_id: string; profile?: Profile } }>
> {
  const { data, error } = await supabase
    .from('payments')
    .select(
      `
      *,
      order:orders(
        id,
        customer_id,
        profile:profiles(*)
      )
    `
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Array<
    Payment & { order?: { id: string; customer_id: string; profile?: Profile } }
  >;
}
