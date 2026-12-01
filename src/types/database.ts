export type UserRole = 'CUSTOMER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'DISABLED';
export type AvailabilityStatus = 'AVAILABLE' | 'DEACTIVATED';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'COMPLETED'
  | 'PAYMENT_FAILED'
  | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string;
  username: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  account_status: AccountStatus;
  created_at: string;
  updated_at: string;
}

export interface Artist {
  id: string;
  name: string;
  biography: string | null;
  image_path: string | null;
  created_at: string;
}

export interface Genre {
  id: string;
  name: string;
  description: string | null;
}

export interface Album {
  id: string;
  title: string;
  artist_id: string;
  cover_image_path: string | null;
  price: number;
  release_date: string | null;
  availability_status: AvailabilityStatus;
  created_at: string;
  artist?: Artist;
}

export interface Music {
  id: string;
  title: string;
  artist_id: string;
  album_id: string | null;
  genre_id: string;
  price: number;
  duration: string;
  release_date: string | null;
  cover_image_path: string | null;
  preview_file_path: string | null;
  audio_file_path: string | null;
  availability_status: AvailabilityStatus;
  created_at: string;
  updated_at: string;
  artist?: Artist;
  album?: Album | null;
  genre?: Genre;
}

export interface CartItemView {
  cart_item_id: string;
  music_id: string | null;
  album_id: string | null;
  item_type: 'SONG' | 'ALBUM';
  title: string;
  artist_name: string;
  cover_image_path: string | null;
  unit_price: number;
  quantity: number;
  subtotal: number;
  availability_status: AvailabilityStatus;
}

export interface CartSummary {
  cart_id: string | null;
  item_count: number;
  total_amount: number;
  items: CartItemView[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  music_id: string | null;
  album_id: string | null;
  item_title: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: string;
  transaction_reference: string;
  payment_status: PaymentStatus;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  total_amount: number;
  order_status: OrderStatus;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  payments?: Payment[];
  profile?: Profile;
}

export interface PurchasedMusic {
  id: string;
  customer_id: string;
  order_id: string;
  music_id: string;
  purchased_at: string;
  music?: Music;
}

export interface AdminDashboardStats {
  total_customers: number;
  total_music: number;
  total_orders: number;
  successful_payments: number;
  pending_orders: number;
  total_revenue: number;
  best_selling_music: Array<{
    music_id: string;
    title: string;
    artist_name: string;
    genre_name: string;
    price: number;
    sales_count: number;
    estimated_revenue: number;
  }>;
  recent_transactions: Array<{
    id: string;
    order_id: string;
    amount: number;
    payment_method: string;
    transaction_reference: string;
    payment_status: PaymentStatus;
    created_at: string;
    customer_name: string | null;
    customer_email: string;
  }>;
}

export interface SalesReportData {
  summary: {
    total_orders: number;
    paid_orders: number;
    failed_payments: number;
    total_revenue: number;
  };
  daily_revenue: Array<{
    date: string;
    revenue: number;
    transactions: number;
  }>;
  genre_sales: Array<{
    genre: string;
    units_sold: number;
    revenue: number;
  }>;
  detailed_rows: Array<{
    order_id: string;
    order_date: string;
    customer_name: string | null;
    customer_email: string;
    total_amount: number;
    order_status: OrderStatus;
    payment_status: PaymentStatus | null;
    payment_method: string | null;
    transaction_reference: string | null;
  }>;
}
