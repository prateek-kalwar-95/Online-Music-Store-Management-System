-- Migration: 20261201000002_rls_and_policies.sql
-- Description: Row Level Security (RLS) and Storage Policies for MusicVault

-- Helper Security Functions (SECURITY DEFINER with fixed search_path to prevent recursion and injection)
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'ADMIN' AND account_status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_customer(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND account_status = 'ACTIVE'
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchased_music ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES POLICIES
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
CREATE POLICY "Profiles read policy" ON public.profiles
    FOR SELECT USING (
        auth.uid() = id OR public.is_admin(auth.uid())
    );

DROP POLICY IF EXISTS "User update own profile" ON public.profiles;
CREATE POLICY "User update own profile" ON public.profiles
    FOR UPDATE USING (
        auth.uid() = id AND public.is_active_customer(auth.uid())
    ) WITH CHECK (
        auth.uid() = id AND role = 'CUSTOMER' AND account_status = 'ACTIVE'
    );

DROP POLICY IF EXISTS "Admin manage all profiles" ON public.profiles;
CREATE POLICY "Admin manage all profiles" ON public.profiles
    FOR ALL USING (
        public.is_admin(auth.uid())
    );

-- 2. CATALOG POLICIES (Public read available; Admin full manage)
-- Artists
DROP POLICY IF EXISTS "Anyone can view artists" ON public.artists;
CREATE POLICY "Anyone can view artists" ON public.artists
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage artists" ON public.artists;
CREATE POLICY "Admin manage artists" ON public.artists
    FOR ALL USING (public.is_admin(auth.uid()));

-- Albums
DROP POLICY IF EXISTS "Anyone can view available albums" ON public.albums;
CREATE POLICY "Anyone can view available albums" ON public.albums
    FOR SELECT USING (
        availability_status = 'AVAILABLE' OR public.is_admin(auth.uid())
    );

DROP POLICY IF EXISTS "Admin manage albums" ON public.albums;
CREATE POLICY "Admin manage albums" ON public.albums
    FOR ALL USING (public.is_admin(auth.uid()));

-- Genres
DROP POLICY IF EXISTS "Anyone can view genres" ON public.genres;
CREATE POLICY "Anyone can view genres" ON public.genres
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage genres" ON public.genres;
CREATE POLICY "Admin manage genres" ON public.genres
    FOR ALL USING (public.is_admin(auth.uid()));

-- Music
DROP POLICY IF EXISTS "Anyone can view available music" ON public.music;
CREATE POLICY "Anyone can view available music" ON public.music
    FOR SELECT USING (
        availability_status = 'AVAILABLE' OR public.is_admin(auth.uid())
    );

DROP POLICY IF EXISTS "Admin manage music" ON public.music;
CREATE POLICY "Admin manage music" ON public.music
    FOR ALL USING (public.is_admin(auth.uid()));

-- 3. CARTS POLICIES
DROP POLICY IF EXISTS "Customer manage own cart" ON public.carts;
CREATE POLICY "Customer manage own cart" ON public.carts
    FOR ALL USING (
        (auth.uid() = customer_id AND public.is_active_customer(auth.uid()))
        OR public.is_admin(auth.uid())
    );

-- 4. CART_ITEMS POLICIES
DROP POLICY IF EXISTS "Customer manage own cart items" ON public.cart_items;
CREATE POLICY "Customer manage own cart items" ON public.cart_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.carts 
            WHERE carts.id = cart_items.cart_id 
              AND ((carts.customer_id = auth.uid() AND public.is_active_customer(auth.uid())) 
                   OR public.is_admin(auth.uid()))
        )
    );

-- 5. ORDERS POLICIES
DROP POLICY IF EXISTS "Customer view own orders" ON public.orders;
CREATE POLICY "Customer view own orders" ON public.orders
    FOR SELECT USING (
        auth.uid() = customer_id OR public.is_admin(auth.uid())
    );

DROP POLICY IF EXISTS "Admin manage orders" ON public.orders;
CREATE POLICY "Admin manage orders" ON public.orders
    FOR ALL USING (public.is_admin(auth.uid()));

-- 6. ORDER_ITEMS POLICIES
DROP POLICY IF EXISTS "Customer view own order items" ON public.order_items;
CREATE POLICY "Customer view own order items" ON public.order_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders 
            WHERE orders.id = order_items.order_id 
              AND (orders.customer_id = auth.uid() OR public.is_admin(auth.uid()))
        )
    );

DROP POLICY IF EXISTS "Admin manage order items" ON public.order_items;
CREATE POLICY "Admin manage order items" ON public.order_items
    FOR ALL USING (public.is_admin(auth.uid()));

-- 7. PAYMENTS POLICIES
DROP POLICY IF EXISTS "Customer view own payments" ON public.payments;
CREATE POLICY "Customer view own payments" ON public.payments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders 
            WHERE orders.id = payments.order_id 
              AND (orders.customer_id = auth.uid() OR public.is_admin(auth.uid()))
        )
    );

DROP POLICY IF EXISTS "Admin manage payments" ON public.payments;
CREATE POLICY "Admin manage payments" ON public.payments
    FOR ALL USING (public.is_admin(auth.uid()));

-- 8. PURCHASED_MUSIC POLICIES
DROP POLICY IF EXISTS "Customer view own purchased music" ON public.purchased_music;
CREATE POLICY "Customer view own purchased music" ON public.purchased_music
    FOR SELECT USING (
        (auth.uid() = customer_id AND public.is_active_customer(auth.uid()))
        OR public.is_admin(auth.uid())
    );

DROP POLICY IF EXISTS "Admin manage purchased music" ON public.purchased_music;
CREATE POLICY "Admin manage purchased music" ON public.purchased_music
    FOR ALL USING (public.is_admin(auth.uid()));

-- 9. STORAGE POLICIES
-- album-covers: public select, admin all
DROP POLICY IF EXISTS "Public can view album covers" ON storage.objects;
CREATE POLICY "Public can view album covers" ON storage.objects
    FOR SELECT USING (bucket_id = 'album-covers');

DROP POLICY IF EXISTS "Admin can upload album covers" ON storage.objects;
CREATE POLICY "Admin can upload album covers" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'album-covers' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin can update album covers" ON storage.objects;
CREATE POLICY "Admin can update album covers" ON storage.objects
    FOR UPDATE USING (bucket_id = 'album-covers' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin can delete album covers" ON storage.objects;
CREATE POLICY "Admin can delete album covers" ON storage.objects
    FOR DELETE USING (bucket_id = 'album-covers' AND public.is_admin(auth.uid()));

-- music-previews: public select, admin all
DROP POLICY IF EXISTS "Public can view music previews" ON storage.objects;
CREATE POLICY "Public can view music previews" ON storage.objects
    FOR SELECT USING (bucket_id = 'music-previews');

DROP POLICY IF EXISTS "Admin can upload music previews" ON storage.objects;
CREATE POLICY "Admin can upload music previews" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'music-previews' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin can update music previews" ON storage.objects;
CREATE POLICY "Admin can update music previews" ON storage.objects
    FOR UPDATE USING (bucket_id = 'music-previews' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin can delete music previews" ON storage.objects;
CREATE POLICY "Admin can delete music previews" ON storage.objects
    FOR DELETE USING (bucket_id = 'music-previews' AND public.is_admin(auth.uid()));

-- music-files: private! Only admin direct access; Customers access via signed URLs
DROP POLICY IF EXISTS "Admin can manage music files" ON storage.objects;
CREATE POLICY "Admin can manage music files" ON storage.objects
    FOR ALL USING (bucket_id = 'music-files' AND public.is_admin(auth.uid()));

-- avatars: public select, authenticated user manage own avatar
DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars" ON storage.objects
    FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
    );
