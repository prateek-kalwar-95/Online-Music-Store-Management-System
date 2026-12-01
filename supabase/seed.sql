-- MusicVault (OMSMS) Seed Reference Data
-- Note: For full demonstration accounts (auth.users + profiles) and Storage uploads (artwork & audio),
-- run the secure development-only seed script:
--   npx tsx scripts/seed-demo-data.ts
--
-- This SQL file seeds the 6 baseline genres idempotently for local `supabase db reset`.

INSERT INTO public.genres (name, description) VALUES
  ('Pop', 'Catchy contemporary melodies, bright production, and vocal hooks'),
  ('Rock', 'Guitar-driven anthems, dynamic percussion, and energetic rhythms'),
  ('Jazz', 'Improvisational brass, warm upright bass, and expressive swing'),
  ('Classical', 'Orchestral arrangements, chamber strings, and timeless compositions'),
  ('Electronic', 'Synthesizer soundscapes, pulsing basslines, and crisp beats'),
  ('Instrumental', 'Acoustic and ambient pieces focused purely on melody and texture')
ON CONFLICT (name) DO NOTHING;
