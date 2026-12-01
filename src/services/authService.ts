import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('check_username_available', {
    p_username: username.trim(),
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function registerCustomer(payload: {
  email: string;
  password: string;
  fullName: string;
  username: string;
  phone?: string;
}) {
  const available = await checkUsernameAvailable(payload.username);
  if (!available) {
    throw new Error('This username is already taken. Please choose another username.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName.trim(),
        username: payload.username.trim(),
        phone: payload.phone?.trim() || '',
      },
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function requestPasswordReset(email: string) {
  const redirectTo = `${window.location.origin}/login`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new Error(error.message);
}

export async function updateCustomerProfile(payload: {
  full_name: string;
  username?: string;
  phone?: string;
  avatar_url?: string;
}): Promise<Profile> {
  const { data, error } = await supabase.rpc('update_customer_profile', {
    p_full_name: payload.full_name,
    p_username: payload.username ?? null,
    p_phone: payload.phone ?? null,
    p_avatar_url: payload.avatar_url ?? null,
  });
  if (error) throw new Error(error.message);
  return data as Profile;
}
