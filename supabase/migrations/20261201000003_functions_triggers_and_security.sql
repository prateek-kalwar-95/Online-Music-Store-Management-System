-- Migration: 20261201000003_functions_triggers_and_security.sql
-- Description: Triggers, RPC Functions, Security Guards, and Transactional Business Logic

-- 1. Partial unique index to guarantee at most one SUCCESS payment per order
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_successful_payment_per_order
ON public.payments (order_id)
WHERE payment_status = 'SUCCESS';

-- 2. Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_music_updated_at ON public.music;
CREATE TRIGGER trg_music_updated_at
    BEFORE UPDATE ON public.music
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_carts_updated_at ON public.carts;
CREATE TRIGGER trg_carts_updated_at
    BEFORE UPDATE ON public.carts
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Auto-create CUSTOMER profile and cart on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_username TEXT;
    v_full_name TEXT;
    v_phone TEXT;
BEGIN
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
    v_username := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'username', '')), '');
    v_phone := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), '');

    INSERT INTO public.profiles (id, email, full_name, username, phone, role, account_status)
    VALUES (
        NEW.id,
        NEW.email,
        v_full_name,
        v_username,
        v_phone,
        'CUSTOMER', -- Always CUSTOMER on self-registration
        'ACTIVE'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.carts (customer_id)
    VALUES (NEW.id)
    ON CONFLICT (customer_id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Prevent privilege escalation on profiles direct updates
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Allow service_role / postgres superuser / internal triggers
    IF current_setting('role', true) = 'service_role' OR auth.uid() IS NULL THEN
        RETURN NEW;
    END IF;

    -- Non-admins cannot change role, account_status, or email directly
    IF NOT public.is_admin(auth.uid()) THEN
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'Unauthorized: cannot modify user role';
        END IF;
        IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
            RAISE EXCEPTION 'Unauthorized: cannot modify account status';
        END IF;
        IF NEW.email IS DISTINCT FROM OLD.email THEN
            RAISE EXCEPTION 'Unauthorized: email must be updated through auth';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_sensitive_columns
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- Tighten RLS policies on orders, order_items, payments, purchased_music so even admins cannot manually fake payments
DROP POLICY IF EXISTS "Admin manage orders" ON public.orders;
CREATE POLICY "Admin view all orders" ON public.orders
    FOR SELECT USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage order items" ON public.order_items;
CREATE POLICY "Admin view all order items" ON public.order_items
    FOR SELECT USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage payments" ON public.payments;
CREATE POLICY "Admin view all payments" ON public.payments
    FOR SELECT USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage purchased music" ON public.purchased_music;
CREATE POLICY "Admin view all purchased music" ON public.purchased_music
    FOR SELECT USING (public.is_admin(auth.uid()));

-- Allow admins to update their own profile too
DROP POLICY IF EXISTS "User update own profile" ON public.profiles;
CREATE POLICY "User update own profile" ON public.profiles
    FOR UPDATE USING (
        auth.uid() = id AND public.is_active_customer(auth.uid())
    ) WITH CHECK (
        auth.uid() = id
    );

-- 5. RPC: update_customer_profile
CREATE OR REPLACE FUNCTION public.update_customer_profile(
    p_full_name TEXT,
    p_username TEXT DEFAULT NULL,
    p_phone TEXT DEFAULT NULL,
    p_avatar_url TEXT DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_updated public.profiles;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_active_customer(v_user_id) THEN
        RAISE EXCEPTION 'Account is disabled or inactive';
    END IF;

    UPDATE public.profiles
    SET
        full_name = COALESCE(NULLIF(TRIM(p_full_name), ''), full_name),
        username = CASE WHEN p_username IS NOT NULL THEN NULLIF(TRIM(p_username), '') ELSE username END,
        phone = CASE WHEN p_phone IS NOT NULL THEN NULLIF(TRIM(p_phone), '') ELSE phone END,
        avatar_url = CASE WHEN p_avatar_url IS NOT NULL THEN NULLIF(TRIM(p_avatar_url), '') ELSE avatar_url END,
        updated_at = NOW()
    WHERE id = v_user_id
    RETURNING * INTO v_updated;

    RETURN v_updated;
END;
$$;

-- 6. RPC: update_customer_status (Admin only)
CREATE OR REPLACE FUNCTION public.update_customer_status(
    p_customer_id UUID,
    p_account_status TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_updated public.profiles;
BEGIN
    IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
        RAISE EXCEPTION 'Unauthorized: Administrator access required';
    END IF;

    IF p_account_status NOT IN ('ACTIVE', 'DISABLED') THEN
        RAISE EXCEPTION 'Invalid account status: must be ACTIVE or DISABLED';
    END IF;

    IF p_customer_id = v_admin_id AND p_account_status = 'DISABLED' THEN
        RAISE EXCEPTION 'Administrators cannot disable their own account';
    END IF;

    UPDATE public.profiles
    SET account_status = p_account_status, updated_at = NOW()
    WHERE id = p_customer_id
    RETURNING * INTO v_updated;

    IF v_updated.id IS NULL THEN
        RAISE EXCEPTION 'Customer profile not found';
    END IF;

    RETURN v_updated;
END;
$$;

-- 7. RPC: get_cart_total (Authoritative backend cart calculation)
CREATE OR REPLACE FUNCTION public.get_cart_total()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_cart_id UUID;
    v_total NUMERIC(10, 2) := 0.00;
    v_item_count INTEGER := 0;
    v_items JSONB := '[]'::jsonb;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_active_customer(v_user_id) THEN
        RAISE EXCEPTION 'Account is disabled';
    END IF;

    SELECT id INTO v_cart_id FROM public.carts WHERE customer_id = v_user_id;

    IF v_cart_id IS NULL THEN
        RETURN jsonb_build_object(
            'cart_id', NULL,
            'item_count', 0,
            'total_amount', 0.00,
            'items', '[]'::jsonb
        );
    END IF;

    SELECT
        COALESCE(SUM(ci.quantity), 0),
        COALESCE(SUM(
            ci.quantity * COALESCE(m.price, al.price, 0)
        ), 0.00),
        COALESCE(jsonb_agg(
            jsonb_build_object(
                'cart_item_id', ci.id,
                'music_id', ci.music_id,
                'album_id', ci.album_id,
                'item_type', CASE WHEN ci.music_id IS NOT NULL THEN 'SONG' ELSE 'ALBUM' END,
                'title', COALESCE(m.title, al.title),
                'artist_name', COALESCE(ma.name, ala.name),
                'cover_image_path', COALESCE(m.cover_image_path, al.cover_image_path),
                'unit_price', COALESCE(m.price, al.price, 0),
                'quantity', ci.quantity,
                'subtotal', ci.quantity * COALESCE(m.price, al.price, 0),
                'availability_status', COALESCE(m.availability_status, al.availability_status)
            ) ORDER BY ci.created_at DESC
        ), '[]'::jsonb)
    INTO v_item_count, v_total, v_items
    FROM public.cart_items ci
    LEFT JOIN public.music m ON m.id = ci.music_id
    LEFT JOIN public.artists ma ON ma.id = m.artist_id
    LEFT JOIN public.albums al ON al.id = ci.album_id
    LEFT JOIN public.artists ala ON ala.id = al.artist_id
    WHERE ci.cart_id = v_cart_id;

    RETURN jsonb_build_object(
        'cart_id', v_cart_id,
        'item_count', v_item_count,
        'total_amount', v_total,
        'items', v_items
    );
END;
$$;

-- 8. RPC: create_order_from_cart (Level 2 DFD 0.5.1 - 0.5.5 Atomic Transaction)
CREATE OR REPLACE FUNCTION public.create_order_from_cart(
    p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_cart_id UUID;
    v_order_id UUID;
    v_existing_order public.orders;
    v_total NUMERIC(10, 2) := 0.00;
    v_item_count INTEGER := 0;
    v_unavailable_title TEXT;
BEGIN
    -- 0.5.1 Validate Order: Verify customer identity & active status
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to create an order';
    END IF;

    IF NOT public.is_active_customer(v_user_id) THEN
        RAISE EXCEPTION 'Customer account is disabled and cannot place orders';
    END IF;

    -- Idempotency check to prevent duplicate orders
    IF p_idempotency_key IS NOT NULL AND TRIM(p_idempotency_key) <> '' THEN
        SELECT * INTO v_existing_order
        FROM public.orders
        WHERE customer_id = v_user_id AND idempotency_key = TRIM(p_idempotency_key);

        IF v_existing_order.id IS NOT NULL THEN
            RETURN jsonb_build_object(
                'order_id', v_existing_order.id,
                'total_amount', v_existing_order.total_amount,
                'order_status', v_existing_order.order_status,
                'idempotent_replay', true
            );
        END IF;
    END IF;

    -- Validate cart exists and lock cart
    SELECT id INTO v_cart_id
    FROM public.carts
    WHERE customer_id = v_user_id
    FOR UPDATE;

    IF v_cart_id IS NULL THEN
        RAISE EXCEPTION 'Shopping cart is empty';
    END IF;

    SELECT COUNT(*) INTO v_item_count
    FROM public.cart_items
    WHERE cart_id = v_cart_id;

    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'Shopping cart is empty. Add items before checking out.';
    END IF;

    -- Validate availability of every cart item
    SELECT COALESCE(m.title, al.title) INTO v_unavailable_title
    FROM public.cart_items ci
    LEFT JOIN public.music m ON m.id = ci.music_id
    LEFT JOIN public.albums al ON al.id = ci.album_id
    WHERE ci.cart_id = v_cart_id
      AND (
          (ci.music_id IS NOT NULL AND (m.id IS NULL OR m.availability_status <> 'AVAILABLE'))
          OR
          (ci.album_id IS NOT NULL AND (al.id IS NULL OR al.availability_status <> 'AVAILABLE'))
      )
    LIMIT 1;

    IF v_unavailable_title IS NOT NULL THEN
        RAISE EXCEPTION 'Item "%" is currently unavailable. Please remove it from your cart.', v_unavailable_title;
    END IF;

    -- 0.5.3 Calculate Total from authoritative database prices
    SELECT COALESCE(SUM(ci.quantity * COALESCE(m.price, al.price)), 0.00)
    INTO v_total
    FROM public.cart_items ci
    LEFT JOIN public.music m ON m.id = ci.music_id
    LEFT JOIN public.albums al ON al.id = ci.album_id
    WHERE ci.cart_id = v_cart_id;

    -- 0.5.2 Create Order & 0.5.4 Confirm Order (PENDING_PAYMENT)
    INSERT INTO public.orders (customer_id, total_amount, order_status, idempotency_key)
    VALUES (
        v_user_id,
        v_total,
        'PENDING_PAYMENT',
        NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '')
    )
    RETURNING id INTO v_order_id;

    -- Snapshot order_items with purchase-time prices
    INSERT INTO public.order_items (
        order_id,
        music_id,
        album_id,
        item_title,
        quantity,
        unit_price,
        subtotal
    )
    SELECT
        v_order_id,
        ci.music_id,
        ci.album_id,
        COALESCE(m.title, al.title),
        ci.quantity,
        COALESCE(m.price, al.price),
        ci.quantity * COALESCE(m.price, al.price)
    FROM public.cart_items ci
    LEFT JOIN public.music m ON m.id = ci.music_id
    LEFT JOIN public.albums al ON al.id = ci.album_id
    WHERE ci.cart_id = v_cart_id;

    -- Clear customer cart items after order is confirmed
    DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

    RETURN jsonb_build_object(
        'order_id', v_order_id,
        'total_amount', v_total,
        'order_status', 'PENDING_PAYMENT',
        'idempotent_replay', false
    );
END;
$$;

-- 9. Internal RPC: finalize_simulated_payment (ONLY executable by service_role via Edge Function)
CREATE OR REPLACE FUNCTION public.finalize_simulated_payment(
    p_order_id UUID,
    p_customer_id UUID,
    p_payment_method TEXT,
    p_outcome TEXT,
    p_transaction_reference TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders;
    v_payment_id UUID;
    v_new_order_status TEXT;
    v_payment_status TEXT;
    v_item RECORD;
BEGIN
    IF p_outcome NOT IN ('SUCCESS', 'FAILED') THEN
        RAISE EXCEPTION 'Invalid payment outcome: must be SUCCESS or FAILED';
    END IF;

    -- Lock order row to prevent concurrent duplicate payments
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF v_order.id IS NULL THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.customer_id <> p_customer_id THEN
        RAISE EXCEPTION 'Unauthorized: order does not belong to this customer';
    END IF;

    IF NOT public.is_active_customer(p_customer_id) THEN
        RAISE EXCEPTION 'Customer account is disabled';
    END IF;

    IF v_order.order_status IN ('PAID', 'COMPLETED', 'CANCELLED') THEN
        RAISE EXCEPTION 'Order is already % and cannot be paid again', v_order.order_status;
    END IF;

    -- Check if a successful payment already exists for this order
    IF EXISTS (
        SELECT 1 FROM public.payments
        WHERE order_id = p_order_id AND payment_status = 'SUCCESS'
    ) THEN
        RAISE EXCEPTION 'Order has already been paid successfully';
    END IF;

    IF p_outcome = 'SUCCESS' THEN
        v_payment_status := 'SUCCESS';
        v_new_order_status := 'PAID';
    ELSE
        v_payment_status := 'FAILED';
        v_new_order_status := 'PAYMENT_FAILED';
    END IF;

    -- Persist payment transaction
    INSERT INTO public.payments (
        order_id,
        amount,
        payment_method,
        transaction_reference,
        payment_status
    )
    VALUES (
        p_order_id,
        v_order.total_amount,
        COALESCE(NULLIF(TRIM(p_payment_method), ''), 'SIMULATED_UPI'),
        p_transaction_reference,
        v_payment_status
    )
    RETURNING id INTO v_payment_id;

    -- Update order status
    UPDATE public.orders
    SET order_status = v_new_order_status, updated_at = NOW()
    WHERE id = p_order_id;

    -- Grant purchase entitlements on SUCCESS (including all tracks for purchased albums)
    IF p_outcome = 'SUCCESS' THEN
        FOR v_item IN
            SELECT music_id, album_id
            FROM public.order_items
            WHERE order_id = p_order_id
        LOOP
            IF v_item.music_id IS NOT NULL THEN
                INSERT INTO public.purchased_music (customer_id, order_id, music_id)
                VALUES (p_customer_id, p_order_id, v_item.music_id)
                ON CONFLICT (customer_id, music_id) DO NOTHING;
            ELSIF v_item.album_id IS NOT NULL THEN
                INSERT INTO public.purchased_music (customer_id, order_id, music_id)
                SELECT p_customer_id, p_order_id, m.id
                FROM public.music m
                WHERE m.album_id = v_item.album_id
                ON CONFLICT (customer_id, music_id) DO NOTHING;
            END IF;
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'payment_id', v_payment_id,
        'order_id', p_order_id,
        'amount', v_order.total_amount,
        'payment_status', v_payment_status,
        'order_status', v_new_order_status,
        'transaction_reference', p_transaction_reference
    );
END;
$$;

-- Restrict direct execution of finalize_simulated_payment from client roles
REVOKE ALL ON FUNCTION public.finalize_simulated_payment(UUID, UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finalize_simulated_payment(UUID, UUID, TEXT, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.finalize_simulated_payment(UUID, UUID, TEXT, TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_simulated_payment(UUID, UUID, TEXT, TEXT, TEXT) TO service_role;

-- 10. RPC: admin_update_order_status (Allows cancelling pending orders or marking PAID orders COMPLETED; blocks manual payment bypass)
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
    p_order_id UUID,
    p_new_status TEXT
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_order public.orders;
BEGIN
    IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
        RAISE EXCEPTION 'Unauthorized: Administrator access required';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF v_order.id IS NULL THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    -- Prevent marking unpaid orders as PAID or COMPLETED outside payment workflow
    IF p_new_status IN ('PAID', 'COMPLETED') AND NOT EXISTS (
        SELECT 1 FROM public.payments WHERE order_id = p_order_id AND payment_status = 'SUCCESS'
    ) THEN
        RAISE EXCEPTION 'Security Violation: Cannot mark an unpaid order as % outside the payment processing workflow', p_new_status;
    END IF;

    IF p_new_status NOT IN ('PENDING_PAYMENT', 'PAID', 'COMPLETED', 'PAYMENT_FAILED', 'CANCELLED') THEN
        RAISE EXCEPTION 'Invalid order status';
    END IF;

    UPDATE public.orders
    SET order_status = p_new_status, updated_at = NOW()
    WHERE id = p_order_id
    RETURNING * INTO v_order;

    RETURN v_order;
END;
$$;

-- 11. RPC: cancel_own_order (Customer can cancel their own PENDING_PAYMENT or PAYMENT_FAILED order)
CREATE OR REPLACE FUNCTION public.cancel_own_order(p_order_id UUID)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_order public.orders;
BEGIN
    IF v_user_id IS NULL OR NOT public.is_active_customer(v_user_id) THEN
        RAISE EXCEPTION 'Unauthorized or inactive account';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF v_order.id IS NULL OR v_order.customer_id <> v_user_id THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.order_status NOT IN ('PENDING_PAYMENT', 'PAYMENT_FAILED') THEN
        RAISE EXCEPTION 'Only pending or failed orders can be cancelled';
    END IF;

    UPDATE public.orders
    SET order_status = 'CANCELLED', updated_at = NOW()
    WHERE id = p_order_id
    RETURNING * INTO v_order;

    RETURN v_order;
END;
$$;

-- 12. RPC: get_admin_dashboard_stats
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_total_customers BIGINT;
    v_total_music BIGINT;
    v_total_orders BIGINT;
    v_successful_payments BIGINT;
    v_pending_orders BIGINT;
    v_total_revenue NUMERIC(12, 2);
    v_best_selling JSONB;
    v_recent_transactions JSONB;
BEGIN
    IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
        RAISE EXCEPTION 'Unauthorized: Administrator access required';
    END IF;

    SELECT COUNT(*) INTO v_total_customers FROM public.profiles WHERE role = 'CUSTOMER';
    SELECT COUNT(*) INTO v_total_music FROM public.music;
    SELECT COUNT(*) INTO v_total_orders FROM public.orders;
    SELECT COUNT(*) INTO v_successful_payments FROM public.payments WHERE payment_status = 'SUCCESS';
    SELECT COUNT(*) INTO v_pending_orders FROM public.orders WHERE order_status = 'PENDING_PAYMENT';
    SELECT COALESCE(SUM(amount), 0.00) INTO v_total_revenue FROM public.payments WHERE payment_status = 'SUCCESS';

    SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_best_selling
    FROM (
        SELECT
            m.id AS music_id,
            m.title,
            a.name AS artist_name,
            g.name AS genre_name,
            m.price,
            COUNT(pm.id) AS sales_count,
            COUNT(pm.id) * m.price AS estimated_revenue
        FROM public.purchased_music pm
        JOIN public.music m ON m.id = pm.music_id
        JOIN public.artists a ON a.id = m.artist_id
        JOIN public.genres g ON g.id = m.genre_id
        GROUP BY m.id, m.title, a.name, g.name, m.price
        ORDER BY sales_count DESC, m.title ASC
        LIMIT 5
    ) t;

    SELECT COALESCE(jsonb_agg(row_to_json(rt)), '[]'::jsonb) INTO v_recent_transactions
    FROM (
        SELECT
            p.id,
            p.order_id,
            p.amount,
            p.payment_method,
            p.transaction_reference,
            p.payment_status,
            p.created_at,
            pr.full_name AS customer_name,
            pr.email AS customer_email
        FROM public.payments p
        JOIN public.orders o ON o.id = p.order_id
        JOIN public.profiles pr ON pr.id = o.customer_id
        ORDER BY p.created_at DESC
        LIMIT 10
    ) rt;

    RETURN jsonb_build_object(
        'total_customers', v_total_customers,
        'total_music', v_total_music,
        'total_orders', v_total_orders,
        'successful_payments', v_successful_payments,
        'pending_orders', v_pending_orders,
        'total_revenue', v_total_revenue,
        'best_selling_music', v_best_selling,
        'recent_transactions', v_recent_transactions
    );
END;
$$;

-- 13. RPC: get_sales_report
CREATE OR REPLACE FUNCTION public.get_sales_report(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_start TIMESTAMPTZ := COALESCE(p_start_date::timestamptz, NOW() - INTERVAL '30 days');
    v_end TIMESTAMPTZ := COALESCE((p_end_date + 1)::timestamptz, NOW() + INTERVAL '1 day');
    v_daily_revenue JSONB;
    v_genre_sales JSONB;
    v_summary JSONB;
    v_detailed_rows JSONB;
BEGIN
    IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
        RAISE EXCEPTION 'Unauthorized: Administrator access required';
    END IF;

    SELECT jsonb_build_object(
        'total_orders', COUNT(DISTINCT o.id),
        'paid_orders', COUNT(DISTINCT o.id) FILTER (WHERE o.order_status IN ('PAID', 'COMPLETED')),
        'failed_payments', COUNT(p.id) FILTER (WHERE p.payment_status = 'FAILED'),
        'total_revenue', COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status = 'SUCCESS'), 0.00)
    ) INTO v_summary
    FROM public.orders o
    LEFT JOIN public.payments p ON p.order_id = o.id
    WHERE o.created_at >= v_start AND o.created_at < v_end;

    SELECT COALESCE(jsonb_agg(row_to_json(d)), '[]'::jsonb) INTO v_daily_revenue
    FROM (
        SELECT
            TO_CHAR(DATE_TRUNC('day', p.created_at), 'YYYY-MM-DD') AS date,
            COALESCE(SUM(p.amount), 0.00) AS revenue,
            COUNT(p.id) AS transactions
        FROM public.payments p
        WHERE p.payment_status = 'SUCCESS'
          AND p.created_at >= v_start AND p.created_at < v_end
        GROUP BY DATE_TRUNC('day', p.created_at)
        ORDER BY DATE_TRUNC('day', p.created_at) ASC
    ) d;

    SELECT COALESCE(jsonb_agg(row_to_json(gs)), '[]'::jsonb) INTO v_genre_sales
    FROM (
        SELECT
            g.name AS genre,
            COUNT(pm.id) AS units_sold,
            COALESCE(SUM(m.price), 0.00) AS revenue
        FROM public.genres g
        LEFT JOIN public.music m ON m.genre_id = g.id
        LEFT JOIN public.purchased_music pm ON pm.music_id = m.id
            AND pm.purchased_at >= v_start AND pm.purchased_at < v_end
        GROUP BY g.id, g.name
        ORDER BY revenue DESC, units_sold DESC
    ) gs;

    SELECT COALESCE(jsonb_agg(row_to_json(dr)), '[]'::jsonb) INTO v_detailed_rows
    FROM (
        SELECT
            o.id AS order_id,
            o.created_at AS order_date,
            pr.full_name AS customer_name,
            pr.email AS customer_email,
            o.total_amount,
            o.order_status,
            p.payment_status,
            p.payment_method,
            p.transaction_reference
        FROM public.orders o
        JOIN public.profiles pr ON pr.id = o.customer_id
        LEFT JOIN public.payments p ON p.order_id = o.id
        WHERE o.created_at >= v_start AND o.created_at < v_end
        ORDER BY o.created_at DESC
    ) dr;

    RETURN jsonb_build_object(
        'summary', v_summary,
        'daily_revenue', v_daily_revenue,
        'genre_sales', v_genre_sales,
        'detailed_rows', v_detailed_rows
    );
END;
$$;
