import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Disc3, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { formatINR, getPublicStorageUrl } from '@/utils/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function CartPage() {
  const { cart, isLoading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Shopping Cart</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Your cart is persisted in PostgreSQL with authoritative backend pricing
        </p>
      </div>

      {cart.items.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-zinc-400">
            <ShoppingCart className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-zinc-100">Your shopping cart is empty</h2>
            <p className="text-sm text-zinc-400">
              Browse the MusicVault catalog to add singles or full albums.
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/catalog">
              <Button>Browse Music Catalog</Button>
            </Link>
            <Link to="/checkout">
              <Button variant="outline">Test Empty Checkout</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-3">
            {cart.items.map((item) => {
              const cover = getPublicStorageUrl('album-covers', item.cover_image_path);
              return (
                <div
                  key={item.cart_item_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {cover ? (
                      <img
                        src={cover}
                        alt={item.title}
                        className="h-16 w-16 rounded-lg object-cover border border-zinc-800 shrink-0"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 shrink-0">
                        <Disc3 className="h-7 w-7 text-zinc-600" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-400">
                        {item.item_type}
                      </span>
                      <h3 className="truncate font-semibold text-zinc-100">{item.title}</h3>
                      <p className="truncate text-sm text-zinc-400">{item.artist_name}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Unit Price: {formatINR(item.unit_price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.quantity > 1) {
                            updateQuantity({
                              cartItemId: item.cart_item_id,
                              quantity: item.quantity - 1,
                            });
                          }
                        }}
                        disabled={item.quantity <= 1}
                        className="p-2 text-zinc-300 hover:text-white disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity({
                            cartItemId: item.cart_item_id,
                            quantity: item.quantity + 1,
                          })
                        }
                        className="p-2 text-zinc-300 hover:text-white"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[85px]">
                      <p className="font-semibold text-zinc-100">{formatINR(item.subtotal)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.cart_item_id)}
                      className="rounded-md p-2 text-zinc-500 hover:bg-red-950/50 hover:text-red-400 transition-colors"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-zinc-400">
                    <span>Items ({cart.item_count})</span>
                    <span>{formatINR(cart.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Digital Delivery</span>
                    <span className="text-emerald-400">Instant (Free)</span>
                  </div>
                  <div className="border-t border-zinc-800 pt-3 flex justify-between text-base font-bold text-zinc-100">
                    <span>Total Amount</span>
                    <span>{formatINR(cart.total_amount)}</span>
                  </div>
                </div>

                <Button className="w-full" size="lg" onClick={() => navigate('/checkout')}>
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
