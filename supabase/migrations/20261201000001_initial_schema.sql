-- Migration: 20261201000001_initial_schema.sql
-- Description: Core OMSMS Database Schema for MusicVault

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE (Maps to D1 Customer DB, linked with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT NOT NULL,
    username TEXT UNIQUE,
    phone TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
    account_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (account_status IN ('ACTIVE', 'DISABLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ARTISTS TABLE (D2 Music DB)
CREATE TABLE IF NOT EXISTS public.artists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    biography TEXT,
    image_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. ALBUMS TABLE (D2 Music DB)
CREATE TABLE IF NOT EXISTS public.albums (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
    cover_image_path TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    release_date DATE DEFAULT CURRENT_DATE,
    availability_status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability_status IN ('AVAILABLE', 'DEACTIVATED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. GENRES TABLE (D2 Music DB)
CREATE TABLE IF NOT EXISTS public.genres (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

-- 5. MUSIC TABLE (D2 Music DB)
CREATE TABLE IF NOT EXISTS public.music (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
    album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
    genre_id UUID NOT NULL REFERENCES public.genres(id) ON DELETE RESTRICT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    duration TEXT NOT NULL, -- e.g. "3:45"
    release_date DATE DEFAULT CURRENT_DATE,
    cover_image_path TEXT,
    preview_file_path TEXT,
    audio_file_path TEXT,
    availability_status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability_status IN ('AVAILABLE', 'DEACTIVATED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CARTS TABLE (D3 Cart DB)
CREATE TABLE IF NOT EXISTS public.carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. CART_ITEMS TABLE (D3 Cart DB)
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
    music_id UUID REFERENCES public.music(id) ON DELETE CASCADE,
    album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_item_type CHECK (
        (music_id IS NOT NULL AND album_id IS NULL) OR 
        (music_id IS NULL AND album_id IS NOT NULL)
    )
);

-- Unique constraints to prevent duplicate items in a cart
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_cart_music ON public.cart_items (cart_id, music_id) WHERE music_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_cart_album ON public.cart_items (cart_id, album_id) WHERE album_id IS NOT NULL;

-- 8. ORDERS TABLE (D4 Order DB)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
    order_status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (order_status IN ('PENDING_PAYMENT', 'PAID', 'COMPLETED', 'PAYMENT_FAILED', 'CANCELLED')),
    idempotency_key TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. ORDER_ITEMS TABLE (D4 Order DB)
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    music_id UUID REFERENCES public.music(id) ON DELETE SET NULL,
    album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
    item_title TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    CONSTRAINT chk_order_item_type CHECK (
        (music_id IS NOT NULL AND album_id IS NULL) OR 
        (music_id IS NULL AND album_id IS NOT NULL)
    )
);

-- 10. PAYMENTS TABLE (D4 Order DB)
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    payment_method TEXT NOT NULL DEFAULT 'SIMULATED_CARD',
    transaction_reference TEXT NOT NULL UNIQUE,
    payment_status TEXT NOT NULL CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PURCHASED_MUSIC TABLE (Entitlements in D4 Order DB)
CREATE TABLE IF NOT EXISTS public.purchased_music (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    music_id UUID NOT NULL REFERENCES public.music(id) ON DELETE CASCADE,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_customer_music_entitlement UNIQUE (customer_id, music_id)
);

-- Indexes for fast querying & search
CREATE INDEX IF NOT EXISTS idx_music_title ON public.music(title);
CREATE INDEX IF NOT EXISTS idx_music_artist ON public.music(artist_id);
CREATE INDEX IF NOT EXISTS idx_music_genre ON public.music(genre_id);
CREATE INDEX IF NOT EXISTS idx_music_album ON public.music(album_id);
CREATE INDEX IF NOT EXISTS idx_music_availability ON public.music(availability_status);
CREATE INDEX IF NOT EXISTS idx_albums_artist ON public.albums(artist_id);
CREATE INDEX IF NOT EXISTS idx_albums_availability ON public.albums(availability_status);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_purchased_music_customer ON public.purchased_music(customer_id);

-- Storage buckets creation
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('album-covers', 'album-covers', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
    ('music-previews', 'music-previews', true, 10485760, ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg']),
    ('music-files', 'music-files', false, 52428800, ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/flac', 'audio/ogg']),
    ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
