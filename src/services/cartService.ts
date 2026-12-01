import { supabase } from '@/lib/supabase';
import type { CartSummary } from '@/types/database';

export async function fetchCartSummary(): Promise<CartSummary> {
  const { data, error } = await supabase.rpc('get_cart_total');
  if (error) throw new Error(error.message);
  return (data ?? {
    cart_id: null,
    item_count: 0,
    total_amount: 0,
    items: [],
  }) as CartSummary;
}

async function ensureCustomerCartId(customerId: string): Promise<string> {
  const { data: existing, error: fetchErr } = await supabase
    .from('carts')
    .select('id')
    .eq('customer_id', customerId)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (existing?.id) return existing.id;

  const { data: created, error: createErr } = await supabase
    .from('carts')
    .insert({ customer_id: customerId })
    .select('id')
    .single();

  if (createErr) throw new Error(createErr.message);
  return created.id;
}

export async function addToCart(params: {
  customerId: string;
  musicId?: string;
  albumId?: string;
  quantity?: number;
}): Promise<void> {
  const { customerId, musicId, albumId, quantity = 1 } = params;
  if ((!musicId && !albumId) || (musicId && albumId)) {
    throw new Error('Must specify either a song or an album');
  }
  if (quantity < 1) {
    throw new Error('Quantity must be at least 1');
  }

  const cartId = await ensureCustomerCartId(customerId);

  let existingQuery = supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cartId);

  if (musicId) {
    existingQuery = existingQuery.eq('music_id', musicId);
  } else if (albumId) {
    existingQuery = existingQuery.eq('album_id', albumId);
  }

  const { data: existingItem, error: existingErr } = await existingQuery.maybeSingle();
  if (existingErr) throw new Error(existingErr.message);

  if (existingItem) {
    const { error: updateErr } = await supabase
      .from('cart_items')
      .update({ quantity: existingItem.quantity + quantity })
      .eq('id', existingItem.id);
    if (updateErr) throw new Error(updateErr.message);
  } else {
    const { error: insertErr } = await supabase.from('cart_items').insert({
      cart_id: cartId,
      music_id: musicId ?? null,
      album_id: albumId ?? null,
      quantity,
    });
    if (insertErr) throw new Error(insertErr.message);
  }
}

export async function updateCartItemQuantity(
  cartItemId: string,
  quantity: number
): Promise<void> {
  if (quantity < 1) {
    throw new Error('Quantity must be at least 1');
  }
  const { error } = await supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', cartItemId);
  if (error) throw new Error(error.message);
}

export async function removeCartItem(cartItemId: string): Promise<void> {
  const { error } = await supabase.from('cart_items').delete().eq('id', cartItemId);
  if (error) throw new Error(error.message);
}
