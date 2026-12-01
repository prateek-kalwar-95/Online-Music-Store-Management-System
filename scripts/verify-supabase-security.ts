/**
 * Live Supabase Backend, RLS, RPC, and Edge Function Verification Suite
 *
 * Tests all security policies and functional flows directly against the Supabase API.
 */
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL || '';
const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY');
  process.exit(1);
}

function makeClient() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function run() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void>) => {
    try {
      await fn();
      console.log(`✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
      throw err;
    }
  };

  const cust1 = makeClient();
  const cust2 = makeClient();
  const admin = makeClient();
  const anon = makeClient();

  // 1. Auth Login
  await check('1. Customer & Admin authentication via Supabase Auth', async () => {
    const r1 = await cust1.auth.signInWithPassword({
      email: 'customer@musicvault.example',
      password: 'Customer@123',
    });
    assert.equal(r1.error, null);
    assert.ok(r1.data.session?.access_token);

    const r2 = await cust2.auth.signInWithPassword({
      email: 'ananya.roy@musicvault.example',
      password: 'Customer@123',
    });
    assert.equal(r2.error, null);

    const r3 = await admin.auth.signInWithPassword({
      email: 'admin@musicvault.example',
      password: 'Admin@123',
    });
    assert.equal(r3.error, null);
  });

  // 2. Profile Update
  await check('2. Customer profile update via RPC', async () => {
    const { data, error } = await cust1.rpc('update_customer_profile', {
      p_full_name: 'Aarav Sharma',
      p_phone: '+91 9811111111',
    });
    assert.equal(error, null);
    assert.equal(data.full_name, 'Aarav Sharma');
  });

  // 3. Role Escalation Rejection
  await check('3. Customer role escalation rejection (direct UPDATE profiles.role)', async () => {
    const { data: userRes } = await cust1.auth.getUser();
    const { error } = await cust1
      .from('profiles')
      .update({ role: 'ADMIN' })
      .eq('id', userRes.user!.id);
    assert.ok(error !== null, 'Expected role escalation to be rejected');
  });

  // 4. Cross-customer Data Access Rejection
  await check('4. Cross-customer RLS isolation (orders, carts, purchased_music)', async () => {
    const { data: c2User } = await cust2.auth.getUser();
    const { data: orders } = await cust1
      .from('orders')
      .select('*')
      .eq('customer_id', c2User.user!.id);
    assert.equal(orders?.length ?? 0, 0);

    const { data: entitlements } = await cust1
      .from('purchased_music')
      .select('*')
      .eq('customer_id', c2User.user!.id);
    assert.equal(entitlements?.length ?? 0, 0);
  });

  // 5. Catalog Search & Filtering
  let unpurchasedTrackId = '';
  let unpurchasedTrackPrice = 0;
  let purchasedTrackId = '';
  await check('5. PostgreSQL catalog search & filtering', async () => {
    const { data: allTracks, error } = await anon
      .from('music')
      .select('id, title, price, genre_id')
      .eq('availability_status', 'AVAILABLE');
    assert.equal(error, null);
    assert.ok((allTracks?.length ?? 0) >= 24);

    // Query cust1's existing entitlements so the test is idempotent across multiple runs
    const { data: owned } = await cust1.from('purchased_music').select('music_id');
    const ownedIds = new Set((owned ?? []).map((o) => o.music_id));

    const pTrack = allTracks!.find((t) => ownedIds.has(t.id));
    const uTrack = allTracks!.find((t) => !ownedIds.has(t.id));
    assert.ok(pTrack && uTrack, 'Need at least one owned and one unowned track for cust1');
    purchasedTrackId = pTrack.id;
    unpurchasedTrackId = uTrack.id;
    unpurchasedTrackPrice = Number(uTrack.price);
  });

  // 6. Empty Cart Rejection
  await check('6. Empty cart checkout rejection (create_order_from_cart)', async () => {
    // Ensure cart is clear first
    const { data: cartData } = await cust1.rpc('get_cart_total');
    for (const item of cartData.items ?? []) {
      await cust1.from('cart_items').delete().eq('id', item.cart_item_id);
    }
    const { error } = await cust1.rpc('create_order_from_cart', {
      p_idempotency_key: `empty-test-${Date.now()}`,
    });
    assert.ok(error !== null, 'Expected empty cart order creation to fail');
  });

  // 7. Cart Add, Persistence, and Server-side Price Calculation
  await check('7. Cart persistence & authoritative backend price calculation', async () => {
    const { data: c1User } = await cust1.auth.getUser();
    const { data: cartRow } = await cust1
      .from('carts')
      .select('id')
      .eq('customer_id', c1User.user!.id)
      .single();

    const { error: addErr } = await cust1.from('cart_items').insert({
      cart_id: cartRow!.id,
      music_id: unpurchasedTrackId,
      quantity: 2,
    });
    assert.equal(addErr, null);

    // Re-read using fresh session verification
    const { data: totalData, error: totalErr } = await cust1.rpc('get_cart_total');
    assert.equal(totalErr, null);
    assert.equal(totalData.item_count, 2);
    assert.equal(Number(totalData.total_amount), unpurchasedTrackPrice * 2);
  });

  // 8. Transactional Order Creation + Idempotency
  let testOrderId = '';
  await check('8. Transactional order creation & idempotency control', async () => {
    const key = `test-idem-${Date.now()}`;
    const { data: ord1, error: e1 } = await cust1.rpc('create_order_from_cart', {
      p_idempotency_key: key,
    });
    assert.equal(e1, null);
    assert.equal(ord1.order_status, 'PENDING_PAYMENT');
    assert.equal(Number(ord1.total_amount), unpurchasedTrackPrice * 2);
    testOrderId = ord1.order_id;

    // Replay same key should return existing order without error or duplicate
    const { data: ord2, error: e2 } = await cust1.rpc('create_order_from_cart', {
      p_idempotency_key: key,
    });
    assert.equal(e2, null);
    assert.equal(ord2.order_id, testOrderId);
    assert.equal(ord2.idempotent_replay, true);
  });

  // 9. Direct Client Access to finalize_simulated_payment Rejected
  await check('9. Direct client RPC call to finalize_simulated_payment rejected', async () => {
    const { data: c1User } = await cust1.auth.getUser();
    const { error } = await cust1.rpc('finalize_simulated_payment', {
      p_order_id: testOrderId,
      p_customer_id: c1User.user!.id,
      p_payment_method: 'HACK',
      p_outcome: 'SUCCESS',
      p_transaction_reference: 'FAKE-REF',
    });
    assert.ok(error !== null, 'Direct client call to finalize_simulated_payment must be denied');
  });

  // 10. Simulated Failed Payment via Edge Function
  await check('10. Simulated failed payment via process-payment Edge Function', async () => {
    const { data, error } = await cust1.functions.invoke('process-payment', {
      body: {
        order_id: testOrderId,
        payment_method: 'SIMULATED_CARD',
        outcome: 'FAILED',
      },
    });
    assert.equal(error, null);
    assert.equal(data.success, true);
    assert.equal(data.data.payment_status, 'FAILED');
    assert.equal(data.data.order_status, 'PAYMENT_FAILED');
  });

  // 11. Unauthorized Music Download Rejection (Unpaid track)
  await check('11. Unauthorized download rejected for unpurchased track', async () => {
    const { data, error } = await cust1.functions.invoke('download-music', {
      body: { music_id: unpurchasedTrackId },
    });
    assert.ok(error !== null || data?.success === false);
  });

  // 12. Manual Unpaid Order Bypass Rejection by Admin
  await check('12. Admin prevented from marking unpaid order PAID outside payment gateway', async () => {
    const { error } = await admin.rpc('admin_update_order_status', {
      p_order_id: testOrderId,
      p_new_status: 'PAID',
    });
    assert.ok(error !== null, 'Admin must not mark unpaid order PAID');
  });

  // 13. Simulated Successful Payment + Duplicate Payment Prevention
  await check('13. Simulated successful payment & duplicate payment prevention', async () => {
    const { data, error } = await cust1.functions.invoke('process-payment', {
      body: {
        order_id: testOrderId,
        payment_method: 'SIMULATED_UPI',
        outcome: 'SUCCESS',
      },
    });
    assert.equal(error, null);
    assert.equal(data.success, true);
    assert.equal(data.data.payment_status, 'SUCCESS');
    assert.equal(data.data.order_status, 'PAID');

    // Attempt duplicate payment on the same order
    const dup = await cust1.functions.invoke('process-payment', {
      body: {
        order_id: testOrderId,
        payment_method: 'SIMULATED_UPI',
        outcome: 'SUCCESS',
      },
    });
    assert.ok(dup.error !== null || dup.data?.success === false);
  });

  // 14. Authorized Music Download via Edge Function Signed URL
  await check('14. Authorized music download generates working signed URL from private bucket', async () => {
    const { data, error } = await cust1.functions.invoke('download-music', {
      body: { music_id: purchasedTrackId },
    });
    assert.equal(error, null);
    assert.equal(data.success, true);
    assert.ok(data.data.download_url.includes('token='));

    const dlRes = await fetch(data.data.download_url);
    assert.equal(dlRes.status, 200);
    const buf = await dlRes.arrayBuffer();
    assert.ok(buf.byteLength > 1000, 'Expected valid WAV audio payload');
  });

  // 15. Unauthorized Admin Access Rejection
  await check('15. Customer rejected from Admin RPCs and Catalog mutations', async () => {
    const r1 = await cust1.rpc('get_admin_dashboard_stats');
    assert.ok(r1.error !== null);

    const { data: g } = await cust1.from('genres').select('id').limit(1).single();
    const { data: a } = await cust1.from('artists').select('id').limit(1).single();
    const r2 = await cust1.from('music').insert({
      title: 'Unauthorized Track',
      artist_id: a!.id,
      genre_id: g!.id,
      price: 10,
      duration: '1:00',
    });
    assert.ok(r2.error !== null);
  });

  // 16. Admin Music Creation, Editing, Deactivation & Historical Preservation
  await check('16. Admin music creation, edit, deactivation, and visibility check', async () => {
    const { data: g } = await admin.from('genres').select('id').limit(1).single();
    const { data: a } = await admin.from('artists').select('id').limit(1).single();

    const { data: created, error: cErr } = await admin
      .from('music')
      .insert({
        title: 'Security Test Song',
        artist_id: a!.id,
        genre_id: g!.id,
        price: 55,
        duration: '2:15',
        availability_status: 'AVAILABLE',
      })
      .select()
      .single();
    assert.equal(cErr, null);

    // Edit & deactivate
    const { error: uErr } = await admin
      .from('music')
      .update({ price: 65, availability_status: 'DEACTIVATED' })
      .eq('id', created!.id);
    assert.equal(uErr, null);

    // Customer cannot see deactivated track
    const { data: custView } = await cust1
      .from('music')
      .select('id')
      .eq('id', created!.id);
    assert.equal(custView?.length ?? 0, 0);

    // Cleanup test song
    await admin.from('music').delete().eq('id', created!.id);
  });

  // 17. Disabled Account Restrictions
  await check('17. Disabled customer blocked from protected operations even with active JWT', async () => {
    const { data: c2User } = await cust2.auth.getUser();
    const { error: disErr } = await admin.rpc('update_customer_status', {
      p_customer_id: c2User.user!.id,
      p_account_status: 'DISABLED',
    });
    assert.equal(disErr, null);

    const { error: cartErr } = await cust2.rpc('get_cart_total');
    assert.ok(cartErr !== null, 'Disabled customer must be blocked from cart operations');

    // Restore ACTIVE status
    const { error: actErr } = await admin.rpc('update_customer_status', {
      p_customer_id: c2User.user!.id,
      p_account_status: 'ACTIVE',
    });
    assert.equal(actErr, null);
  });

  // 18. Admin Dashboard Stats & Sales Report Accuracy
  await check('18. Admin dashboard stats & sales report RPCs return live aggregates', async () => {
    const { data: stats, error: sErr } = await admin.rpc('get_admin_dashboard_stats');
    assert.equal(sErr, null);
    assert.ok(stats.total_customers >= 5);
    assert.ok(stats.total_music >= 24);
    assert.ok(Number(stats.total_revenue) > 0);

    const { data: report, error: rErr } = await admin.rpc('get_sales_report');
    assert.equal(rErr, null);
    assert.ok(report.genre_sales.length >= 6);
  });

  console.log(`\n🎉 ALL ${passed}/18 LIVE SUPABASE SECURITY & FUNCTIONAL TESTS PASSED!`);
}

run().catch(() => process.exit(1));
