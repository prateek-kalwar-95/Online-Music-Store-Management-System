import { supabase } from '@/lib/supabase';
import type { Order } from '@/types/database';

export interface CreateOrderResult {
  order_id: string;
  total_amount: number;
  order_status: string;
  idempotent_replay: boolean;
}

export async function createOrderFromCart(
  idempotencyKey?: string
): Promise<CreateOrderResult> {
  const key =
    idempotencyKey ||
    (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`);

  const { data, error } = await supabase.rpc('create_order_from_cart', {
    p_idempotency_key: key,
  });

  if (error) throw new Error(error.message);
  return data as CreateOrderResult;
}

export async function fetchCustomerOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      payments(*)
    `
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}

export async function fetchOrderById(orderId: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      payments(*)
    `
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Order | null;
}

export async function cancelOwnOrder(orderId: string): Promise<Order> {
  const { data, error } = await supabase.rpc('cancel_own_order', {
    p_order_id: orderId,
  });
  if (error) throw new Error(error.message);
  return data as Order;
}
