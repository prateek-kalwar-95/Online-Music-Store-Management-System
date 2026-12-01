import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

interface DownloadPayload {
  music_id?: string;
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
      return jsonResponse({ success: false, error: 'Authentication required' }, 401);
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Verify valid authentication
    const {
      data: { user },
      error: authError,
    } = await serviceClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ success: false, error: 'Unauthorized: invalid or expired token' }, 401);
    }

    // 2. Verify active customer account
    const { data: profile, error: profileError } = await serviceClient
      .from('profiles')
      .select('id, account_status')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return jsonResponse({ success: false, error: 'Customer profile not found' }, 404);
    }

    if (profile.account_status !== 'ACTIVE') {
      return jsonResponse({ success: false, error: 'Account is disabled. Downloads are restricted.' }, 403);
    }

    // 3. Parse music_id
    const body: DownloadPayload = await req.json();
    const musicId = body.music_id?.trim() ?? '';

    if (!UUID_REGEX.test(musicId)) {
      return jsonResponse({ success: false, error: 'Valid music_id is required' }, 400);
    }

    // 4. Verify purchase entitlement & customer ownership
    const { data: entitlement, error: entitlementError } = await serviceClient
      .from('purchased_music')
      .select('id, order_id, music_id, purchased_at')
      .eq('customer_id', user.id)
      .eq('music_id', musicId)
      .maybeSingle();

    if (entitlementError || !entitlement) {
      return jsonResponse(
        { success: false, error: 'Access denied: you have not purchased this track' },
        403
      );
    }

    // 5. Verify associated order & successful payment
    const { data: order, error: orderError } = await serviceClient
      .from('orders')
      .select('id, customer_id, order_status')
      .eq('id', entitlement.order_id)
      .single();

    if (
      orderError ||
      !order ||
      order.customer_id !== user.id ||
      !['PAID', 'COMPLETED'].includes(order.order_status)
    ) {
      return jsonResponse(
        { success: false, error: 'Access denied: order payment is not verified' },
        403
      );
    }

    const { data: payment, error: paymentError } = await serviceClient
      .from('payments')
      .select('id, payment_status')
      .eq('order_id', order.id)
      .eq('payment_status', 'SUCCESS')
      .maybeSingle();

    if (paymentError || !payment) {
      return jsonResponse(
        { success: false, error: 'Access denied: no verified successful payment found' },
        403
      );
    }

    // 6. Verify music file availability
    const { data: track, error: trackError } = await serviceClient
      .from('music')
      .select('id, title, audio_file_path')
      .eq('id', musicId)
      .single();

    if (trackError || !track || !track.audio_file_path) {
      return jsonResponse({ success: false, error: 'Audio file is currently unavailable' }, 404);
    }

    // 7. Generate short-lived signed URL (120 seconds) from private 'music-files' bucket
    const extMatch = track.audio_file_path.match(/\.[a-z0-9]+$/i);
    const ext = extMatch ? extMatch[0] : '.wav';
    const safeFileName = `${track.title.replace(/[^a-z0-9\-_ ]/gi, '').trim() || 'track'}${ext}`;

    const { data: signedData, error: signedError } = await serviceClient.storage
      .from('music-files')
      .createSignedUrl(track.audio_file_path, 120, {
        download: safeFileName,
      });

    if (signedError || !signedData?.signedUrl) {
      return jsonResponse(
        { success: false, error: signedError?.message || 'Unable to generate secure download link' },
        500
      );
    }

    return jsonResponse({
      success: true,
      data: {
        download_url: signedData.signedUrl,
        expires_in: 120,
        title: track.title,
        file_name: safeFileName,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return jsonResponse({ success: false, error: message }, 500);
  }
});
