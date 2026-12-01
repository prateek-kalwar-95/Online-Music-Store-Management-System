import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  setSession: (session: Session | null) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  loading: true,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });

    const {
      data: { session },
    } = await supabase.auth.getSession();

    await get().setSession(session);
    set({ initialized: true, loading: false });

    supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      await get().setSession(nextSession);
    });
  },

  setSession: async (session) => {
    const user = session?.user ?? null;
    if (!user) {
      set({ session: null, user: null, profile: null, loading: false });
      return;
    }

    set({ session, user });
    await get().refreshProfile();
    set({ loading: false });
  },

  refreshProfile: async () => {
    const user = get().user;
    if (!user) {
      set({ profile: null });
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Failed to load profile:', error.message);
      return null;
    }

    set({ profile: data as Profile | null });
    return data as Profile | null;
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null });
  },
}));
