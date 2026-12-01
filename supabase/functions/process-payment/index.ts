import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

interface ProcessPaymentPayload {
  order_id?: string;
  payment_method?: string;
  outcome?: 'SUCCESS' | 'FAILED';
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !supabaseServiceKey) {
      return jsonResponse({ success: false, error: 'Server configuration error' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse({ success: false, error: 'Missing or invalid authorization token' }, 401);
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Verify authenticated user
    const {
      data: { user },
      error: authError,
    } = await serviceClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ success: false, error: 'Unauthorized: invalid or expired session' }, 401);
    }

    // 2. Verify active customer profile
    const { data: profile, error: profileError } = await serviceClient
      .from('profiles')
      .select('id, account_status, role')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return jsonResponse({ success: false, error: 'Customer profile not found' }, 404);
    }

    if (profile.account_status !== 'ACTIVE') {
      return jsonResponse({ success: false, error: 'Account is disabled and cannot process payments' }, 403);
    }

    // 3. Parse and validate request payload
    const body: ProcessPaymentPayload = await req.json();
    const orderId = body.order_id?.trim() ?? '';
    const paymentMethod = body.payment_method?.trim() || 'SIMULATED_CARD';
    const outcome = body.outcome;

    if (!UUID_REGEX.test(orderId)) {
      return jsonResponse({ success: false, error: 'Valid order_id is required' }, 400);
    }

    if (outcome !== 'SUCCESS' && outcome !== 'FAILED') {
      return jsonResponse({ success: false, error: 'Invalid outcome. Must be SUCCESS or FAILED' }, 400);
    }

    // 4. Verify order ownership and status before finalizing
    const { data: order, error: orderError } = await serviceClient
      .from('orders')
      .select('id, customer_id, total_amount, order_status')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return jsonResponse({ success: false, error: 'Order not found' }, 404);
    }

    if (order.customer_id !== user.id) {
      return jsonResponse({ success: false, error: 'Forbidden: you do not own this order' }, 403);
    }

    if (order.order_status === 'PAID' || order.order_status === 'COMPLETED') {
      return jsonResponse({ success: false, error: 'This order has already been paid' }, 409);
    }

    if (order.order_status === 'CANCELLED') {
      return jsonResponse({ success: false, error: 'Cancelled orders cannot be paid' }, 400);
    }

    // 5. Generate unique simulated payment reference
    const randomPart = crypto.randomUUID().split('-')[0].toUpperCase();
    const transactionReference = `MV-SIM-${Date.now()}-${randomPart}`;

    // 6. Atomically finalize payment, update order status, and create entitlements via protected RPC
    const { data: result, error: rpcError } = await serviceClient.rpc('finalize_simulated_payment', {
      p_order_id: orderId,
      p_customer_id: user.id,
      p_payment_method: paymentMethod,
      p_outcome: outcome,
      p_transaction_reference: transactionReference,
    });

    if (rpcError) {
      return jsonResponse({ success: false, error: rpcError.message }, 400);
    }

    return jsonResponse({
      success: true,
      demo_notice: 'Demo Payment Gateway — No Real Money Involved',
      data: result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return jsonResponse({ success: false, error: message }, 500);
  }
});
