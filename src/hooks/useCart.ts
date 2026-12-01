import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import {
  addToCart,
  fetchCartSummary,
  removeCartItem,
  updateCartItemQuantity,
} from '@/services/cartService';

export const CART_QUERY_KEY = ['cart-summary'] as const;

export function useCart() {
  const { user, profile } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isActive = Boolean(user && profile && profile.account_status === 'ACTIVE');

  const cartQuery = useQuery({
    queryKey: [...CART_QUERY_KEY, user?.id],
    queryFn: fetchCartSummary,
    enabled: isActive,
    staleTime: 1000 * 30,
  });

  const addMutation = useMutation({
    mutationFn: async (params: { musicId?: string; albumId?: string; quantity?: number }) => {
      if (!user) {
        navigate('/login');
        throw new Error('Please sign in to add items to your cart.');
      }
      if (profile?.account_status === 'DISABLED') {
        throw new Error('Your account is disabled and cannot add items to cart.');
      }
      await addToCart({
        customerId: user.id,
        musicId: params.musicId,
        albumId: params.albumId,
        quantity: params.quantity ?? 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      toast.success('Added to your shopping cart');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ cartItemId, quantity }: { cartItemId: string; quantity: number }) =>
      updateCartItemQuantity(cartItemId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (cartItemId: string) => removeCartItem(cartItemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      toast.success('Item removed from cart');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  return {
    cart: cartQuery.data ?? { cart_id: null, item_count: 0, total_amount: 0, items: [] },
    isLoading: cartQuery.isLoading,
    refetch: cartQuery.refetch,
    addItem: addMutation.mutateAsync,
    isAdding: addMutation.isPending,
    updateQuantity: updateMutation.mutateAsync,
    removeItem: removeMutation.mutateAsync,
  };
}
