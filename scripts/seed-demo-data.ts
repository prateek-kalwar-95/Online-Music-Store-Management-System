/**
 * Development-only Demonstration Seed Script for MusicVault (OMSMS)
 *
 * Usage (PowerShell):
 *   $env:VITE_SUPABASE_URL="https://<ref>.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="<service_role_key>"
 *   npx tsx scripts/seed-demo-data.ts
 *
 * WARNING: Never deploy demo credentials to a public production environment.
 */

import { createClient } from '@supabase/supabase-js';
import zlib from 'node:zlib';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    'ERROR: Missing SUPABASE_URL/VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---- Pure Node PNG Generator (512x512 Artwork) ----
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateAlbumArtPng(
  seedIndex: number,
  primaryRgb: [number, number, number],
  accentRgb: [number, number, number]
): Buffer {
  const size = 320;
  const raw = Buffer.alloc(size * (1 + size * 3));

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 3);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const dx = x - size / 2;
      const dy = y - size / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // Sleek dark vinyl & geometric wave motif
      const t = (x + y) / (size * 2);
      const ring = Math.sin(dist * 0.12 + seedIndex) > 0.75 ? 1 : 0;
      const wave = Math.sin(angle * (3 + (seedIndex % 4)) + dist * 0.04) * 0.5 + 0.5;
      const centerHole = dist < 24;
      const vinylDisc = dist > 30 && dist < 130;

      let r = Math.round(12 + primaryRgb[0] * 0.25 * (1 - t) + accentRgb[0] * 0.22 * wave);
      let g = Math.round(12 + primaryRgb[1] * 0.25 * (1 - t) + accentRgb[1] * 0.22 * wave);
      let b = Math.round(18 + primaryRgb[2] * 0.3 * (1 - t) + accentRgb[2] * 0.28 * wave);

      if (vinylDisc) {
        const groove = (Math.floor(dist) % 4 === 0) ? 14 : 0;
        r = Math.min(255, Math.round(r * 0.55 + groove + ring * accentRgb[0] * 0.35));
        g = Math.min(255, Math.round(g * 0.55 + groove + ring * accentRgb[1] * 0.35));
        b = Math.min(255, Math.round(b * 0.55 + groove + ring * accentRgb[2] * 0.35));
      }

      if (dist >= 24 && dist <= 46) {
        r = accentRgb[0];
        g = accentRgb[1];
        b = accentRgb[2];
      }

      if (centerHole) {
        r = 9;
        g = 9;
        b = 11;
      }

      const px = rowStart + 1 + x * 3;
      raw[px] = Math.max(0, Math.min(255, r));
      raw[px + 1] = Math.max(0, Math.min(255, g));
      raw[px + 2] = Math.max(0, Math.min(255, b));
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Pure Node Musical PCM WAV Generator ----
function generateMusicalWav(baseFreq: number, durationSeconds: number, patternSeed: number): Buffer {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  // Pentatonic / harmonic intervals
  const intervals = [1, 1.125, 1.25, 1.5, 1.667, 2.0];
  const noteDuration = 0.45;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const step = Math.floor(t / noteDuration);
    const noteTime = t % noteDuration;
    const noteIdx = (step * (1 + (patternSeed % 3)) + patternSeed) % intervals.length;
    const freq = baseFreq * intervals[noteIdx];

    // Smooth ADSR-like envelope per note + fade-out at track end
    const attack = Math.min(1, noteTime / 0.03);
    const decay = Math.exp(-noteTime * 3.5);
    const masterFade = t > durationSeconds - 0.5 ? Math.max(0, (durationSeconds - t) / 0.5) : 1;

    const fundamental = Math.sin(2 * Math.PI * freq * t);
    const harmonic2 = 0.35 * Math.sin(2 * Math.PI * freq * 2 * t);
    const pad = 0.25 * Math.sin(2 * Math.PI * (baseFreq * 0.5) * t);

    const sample = Math.max(-1, Math.min(1, (fundamental + harmonic2 + pad) * 0.32 * attack * decay * masterFade));
    buf.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  return buf;
}

async function ensureAuthUser(params: {
  email: string;
  password: string;
  fullName: string;
  username: string;
  phone: string;
  role: 'ADMIN' | 'CUSTOMER';
}): Promise<string> {
  const { data: listData } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = listData?.users?.find((u) => u.email === params.email);

  let userId = existing?.id;
  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: params.email,
      password: params.password,
      email_confirm: true,
      user_metadata: {
        full_name: params.fullName,
        username: params.username,
        phone: params.phone,
      },
    });
    if (error || !data.user) {
      throw new Error(`Failed creating auth user ${params.email}: ${error?.message}`);
    }
    userId = data.user.id;
  }

  // Upsert profile & enforce trusted role server-side
  const { error: profErr } = await supabase.from('profiles').upsert({
    id: userId,
    email: params.email,
    full_name: params.fullName,
    username: params.username,
    phone: params.phone,
    role: params.role,
    account_status: 'ACTIVE',
  });
  if (profErr) throw new Error(`Profile upsert error: ${profErr.message}`);

  await supabase.from('carts').upsert({ customer_id: userId }, { onConflict: 'customer_id' });
  return userId;
}

async function main() {
  console.log('--- Seeding MusicVault (OMSMS) Demonstration Data ---');

  // 1. Accounts (1 Admin, 5 Customers)
  console.log('1. Creating demonstration accounts...');
  const adminId = await ensureAuthUser({
    email: 'admin@musicvault.example',
    password: 'Admin@123',
    fullName: 'Vikram Mehta (Admin)',
    username: 'musicvault_admin',
    phone: '+91 9800000001',
    role: 'ADMIN',
  });

  const customerConfigs = [
    {
      email: 'customer@musicvault.example',
      password: 'Customer@123',
      fullName: 'Aarav Sharma',
      username: 'aarav_sharma',
      phone: '+91 9811111111',
    },
    {
      email: 'ananya.roy@musicvault.example',
      password: 'Customer@123',
      fullName: 'Ananya Roy',
      username: 'ananya_roy',
      phone: '+91 9822222222',
    },
    {
      email: 'rohan.verma@musicvault.example',
      password: 'Customer@123',
      fullName: 'Rohan Verma',
      username: 'rohan_verma',
      phone: '+91 9833333333',
    },
    {
      email: 'meera.iyer@musicvault.example',
      password: 'Customer@123',
      fullName: 'Meera Iyer',
      username: 'meera_iyer',
      phone: '+91 9844444444',
    },
    {
      email: 'kabir.das@musicvault.example',
      password: 'Customer@123',
      fullName: 'Kabir Das',
      username: 'kabir_das',
      phone: '+91 9855555555',
    },
  ];

  const customerIds: string[] = [];
  for (const c of customerConfigs) {
    const cid = await ensureAuthUser({ ...c, role: 'CUSTOMER' });
    customerIds.push(cid);
  }
  console.log(`Created/verified 1 admin (${adminId}) and ${customerIds.length} customers.`);

  // 2. Genres (6)
  console.log('2. Seeding genres...');
  const genreSeed = [
    { name: 'Pop', description: 'Contemporary melodies, bright production, and vocal hooks' },
    { name: 'Rock', description: 'Guitar-driven anthems and energetic percussion' },
    { name: 'Jazz', description: 'Improvisational brass, warm upright bass, and swing' },
    { name: 'Classical', description: 'Orchestral arrangements and timeless chamber music' },
    { name: 'Electronic', description: 'Synthesizer soundscapes and crisp electronic grooves' },
    { name: 'Instrumental', description: 'Acoustic and ambient compositions focused on pure melody' },
  ];

  for (const g of genreSeed) {
    await supabase.from('genres').upsert(g, { onConflict: 'name' });
  }
  const { data: genresData } = await supabase.from('genres').select('*');
  const genreMap = new Map((genresData ?? []).map((g) => [g.name, g.id]));

  // 3. Artists (8)
  console.log('3. Seeding 8 artists...');
  const artistSeed = [
    { name: 'Aria Sen', biography: 'Indie pop vocalist and synth producer blending warm pads with crisp beats.' },
    { name: 'The Velvet Rails', biography: 'Alternative rock quartet known for soaring electric guitar riffs.' },
    { name: 'Miles & Co. Trio', biography: 'Late-night contemporary jazz ensemble featuring tenor sax and Rhodes piano.' },
    { name: 'Kolkata Chamber Orchestra', biography: 'Classical string and woodwind collective performing original suites.' },
    { name: 'Kinetix Pulse', biography: 'Electronic music architect crafting analog synthwave and ambient bass.' },
    { name: 'Devika Nair', biography: 'Acoustic fingerstyle guitarist and instrumental composer.' },
    { name: 'Neon Horizon', biography: 'Future-pop duo inspired by retro arcade harmonies.' },
    { name: 'Sitar & Strings Collective', biography: 'Fusion instrumentalists uniting classical acoustic strings with modern ambience.' },
  ];

  const { data: existingArtists } = await supabase.from('artists').select('*');
  const artistMap = new Map((existingArtists ?? []).map((a) => [a.name, a.id]));

  for (const a of artistSeed) {
    if (!artistMap.has(a.name)) {
      const { data: inserted } = await supabase.from('artists').insert(a).select().single();
      if (inserted) artistMap.set(a.name, inserted.id);
    }
  }

  // 4. Albums (8) + Artwork Upload
  console.log('4. Seeding 8 albums and uploading cover artwork...');
  const albumSpecs = [
    { title: 'Citylights & Echoes', artist: 'Aria Sen', price: 199, release_date: '2026-01-15', colors: [[168, 85, 247], [236, 72, 153]] as [[number, number, number], [number, number, number]] },
    { title: 'Copper Sky Sessions', artist: 'The Velvet Rails', price: 249, release_date: '2026-02-02', colors: [[239, 68, 68], [245, 158, 11]] as [[number, number, number], [number, number, number]] },
    { title: 'Blue Note After Hours', artist: 'Miles & Co. Trio', price: 229, release_date: '2026-02-18', colors: [[59, 130, 246], [99, 102, 241]] as [[number, number, number], [number, number, number]] },
    { title: 'Monsoon Nocturnes', artist: 'Kolkata Chamber Orchestra', price: 279, release_date: '2026-03-01', colors: [[16, 185, 129], [56, 189, 248]] as [[number, number, number], [number, number, number]] },
    { title: 'Subzero Circuit', artist: 'Kinetix Pulse', price: 219, release_date: '2026-03-20', colors: [[139, 92, 246], [34, 211, 238]] as [[number, number, number], [number, number, number]] },
    { title: 'Wood & Rain', artist: 'Devika Nair', price: 179, release_date: '2026-04-05', colors: [[245, 158, 11], [16, 185, 129]] as [[number, number, number], [number, number, number]] },
    { title: 'Starlight Drive', artist: 'Neon Horizon', price: 209, release_date: '2026-05-10', colors: [[217, 70, 239], [124, 58, 237]] as [[number, number, number], [number, number, number]] },
    { title: 'Dawn Over Hooghly', artist: 'Sitar & Strings Collective', price: 239, release_date: '2026-06-12', colors: [[251, 146, 60], [168, 85, 247]] as [[number, number, number], [number, number, number]] },
  ];

  const { data: existingAlbums } = await supabase.from('albums').select('*');
  const albumMap = new Map((existingAlbums ?? []).map((al) => [al.title, al]));

  for (let i = 0; i < albumSpecs.length; i++) {
    const spec = albumSpecs[i];
    const coverPath = `covers/album-${i + 1}.png`;
    const pngBuffer = generateAlbumArtPng(i + 1, spec.colors[0], spec.colors[1]);

    await supabase.storage.from('album-covers').upload(coverPath, pngBuffer, {
      contentType: 'image/png',
      upsert: true,
    });

    if (!albumMap.has(spec.title)) {
      const { data: inserted } = await supabase
        .from('albums')
        .insert({
          title: spec.title,
          artist_id: artistMap.get(spec.artist)!,
          cover_image_path: coverPath,
          price: spec.price,
          release_date: spec.release_date,
          availability_status: 'AVAILABLE',
        })
        .select()
        .single();
      if (inserted) albumMap.set(spec.title, inserted);
    }
  }

  // 5. Songs (24 tracks across 8 albums & 6 genres) + Audio Uploads
  console.log('5. Seeding 24 songs and uploading preview + full WAV audio files...');
  const trackSpecs = [
    // Album 1 - Pop
    { title: 'Neon Velvet', artist: 'Aria Sen', album: 'Citylights & Echoes', genre: 'Pop', price: 79, duration: '3:24', freq: 261.63 },
    { title: 'Midnight Rooftop', artist: 'Aria Sen', album: 'Citylights & Echoes', genre: 'Pop', price: 79, duration: '3:42', freq: 293.66 },
    { title: 'Paper Lanterns', artist: 'Aria Sen', album: 'Citylights & Echoes', genre: 'Pop', price: 89, duration: '3:15', freq: 329.63 },
    // Album 2 - Rock
    { title: 'Copper Sky', artist: 'The Velvet Rails', album: 'Copper Sky Sessions', genre: 'Rock', price: 99, duration: '4:12', freq: 220.0 },
    { title: 'Highway Static', artist: 'The Velvet Rails', album: 'Copper Sky Sessions', genre: 'Rock', price: 89, duration: '3:51', freq: 246.94 },
    { title: 'Thunder on Platform 4', artist: 'The Velvet Rails', album: 'Copper Sky Sessions', genre: 'Rock', price: 99, duration: '4:30', freq: 196.0 },
    // Album 3 - Jazz
    { title: 'Velvet Espresso', artist: 'Miles & Co. Trio', album: 'Blue Note After Hours', genre: 'Jazz', price: 89, duration: '4:45', freq: 277.18 },
    { title: 'Rain on Park Street', artist: 'Miles & Co. Trio', album: 'Blue Note After Hours', genre: 'Jazz', price: 95, duration: '5:02', freq: 311.13 },
    { title: 'Quarter Past Two', artist: 'Miles & Co. Trio', album: 'Blue Note After Hours', genre: 'Jazz', price: 85, duration: '3:58', freq: 233.08 },
    // Album 4 - Classical
    { title: 'Prelude in Silver', artist: 'Kolkata Chamber Orchestra', album: 'Monsoon Nocturnes', genre: 'Classical', price: 109, duration: '5:18', freq: 261.63 },
    { title: 'Adagio for Strings & Rain', artist: 'Kolkata Chamber Orchestra', album: 'Monsoon Nocturnes', genre: 'Classical', price: 119, duration: '6:04', freq: 293.66 },
    { title: 'Winter Courtyard Waltz', artist: 'Kolkata Chamber Orchestra', album: 'Monsoon Nocturnes', genre: 'Classical', price: 99, duration: '4:22', freq: 349.23 },
    // Album 5 - Electronic
    { title: 'Subzero Pulse', artist: 'Kinetix Pulse', album: 'Subzero Circuit', genre: 'Electronic', price: 89, duration: '3:36', freq: 220.0 },
    { title: 'Binary Horizon', artist: 'Kinetix Pulse', album: 'Subzero Circuit', genre: 'Electronic', price: 89, duration: '4:05', freq: 246.94 },
    { title: 'Glass Oscillator', artist: 'Kinetix Pulse', album: 'Subzero Circuit', genre: 'Electronic', price: 79, duration: '3:48', freq: 261.63 },
    // Album 6 - Instrumental
    { title: 'Cedar & Mist', artist: 'Devika Nair', album: 'Wood & Rain', genre: 'Instrumental', price: 69, duration: '3:19', freq: 293.66 },
    { title: 'Stillwater Fingerpick', artist: 'Devika Nair', album: 'Wood & Rain', genre: 'Instrumental', price: 69, duration: '3:44', freq: 329.63 },
    { title: 'Quiet Lantern', artist: 'Devika Nair', album: 'Wood & Rain', genre: 'Instrumental', price: 75, duration: '4:01', freq: 392.0 },
    // Album 7 - Pop / Electronic
    { title: 'Starlight Drive', artist: 'Neon Horizon', album: 'Starlight Drive', genre: 'Pop', price: 85, duration: '3:28', freq: 349.23 },
    { title: 'Chrome Sunset', artist: 'Neon Horizon', album: 'Starlight Drive', genre: 'Electronic', price: 85, duration: '3:55', freq: 392.0 },
    { title: 'Retrograde Heart', artist: 'Neon Horizon', album: 'Starlight Drive', genre: 'Pop', price: 79, duration: '3:12', freq: 440.0 },
    // Album 8 - Instrumental / Classical
    { title: 'Dawn Over Hooghly', artist: 'Sitar & Strings Collective', album: 'Dawn Over Hooghly', genre: 'Instrumental', price: 99, duration: '4:50', freq: 261.63 },
    { title: 'Evening Raga Drift', artist: 'Sitar & Strings Collective', album: 'Dawn Over Hooghly', genre: 'Instrumental', price: 99, duration: '5:10', freq: 293.66 },
    { title: 'Riverbank Resonance', artist: 'Sitar & Strings Collective', album: 'Dawn Over Hooghly', genre: 'Classical', price: 105, duration: '4:35', freq: 329.63 },
  ];

  const { data: existingMusic } = await supabase.from('music').select('*');
  const musicMap = new Map((existingMusic ?? []).map((m) => [m.title, m]));

  for (let i = 0; i < trackSpecs.length; i++) {
    const t = trackSpecs[i];
    const album = albumMap.get(t.album)!;
    const previewPath = `previews/track-${i + 1}-preview.wav`;
    const fullPath = `masters/track-${i + 1}-full.wav`;

    // Preview is 5s, full audio is 15s
    const previewWav = generateMusicalWav(t.freq, 5, i + 1);
    const fullWav = generateMusicalWav(t.freq, 15, i + 1);

    await supabase.storage.from('music-previews').upload(previewPath, previewWav, {
      contentType: 'audio/wav',
      upsert: true,
    });
    await supabase.storage.from('music-files').upload(fullPath, fullWav, {
      contentType: 'audio/wav',
      upsert: true,
    });

    if (!musicMap.has(t.title)) {
      const { data: inserted, error } = await supabase
        .from('music')
        .insert({
          title: t.title,
          artist_id: artistMap.get(t.artist)!,
          album_id: album.id,
          genre_id: genreMap.get(t.genre)!,
          price: t.price,
          duration: t.duration,
          release_date: album.release_date,
          cover_image_path: album.cover_image_path,
          preview_file_path: previewPath,
          audio_file_path: fullPath,
          availability_status: 'AVAILABLE',
        })
        .select()
        .single();

      if (error) throw new Error(`Failed inserting track ${t.title}: ${error.message}`);
      musicMap.set(t.title, inserted);
    }
  }

  // 6. Sample Orders, Successful/Failed Payments & Purchase Entitlements
  console.log('6. Seeding sample orders, payments, and purchase entitlements...');
  const { data: existingOrders } = await supabase.from('orders').select('id');
  if (!existingOrders || existingOrders.length === 0) {
    const primaryCustomer = customerIds[0];
    const secondCustomer = customerIds[1];
    const thirdCustomer = customerIds[2];

    const track1 = musicMap.get('Neon Velvet')!;
    const track2 = musicMap.get('Copper Sky')!;
    const track3 = musicMap.get('Velvet Espresso')!;
    const track4 = musicMap.get('Prelude in Silver')!;
    const track5 = musicMap.get('Subzero Pulse')!;

    // Order 1: Completed / Paid for primary customer (customer@musicvault.example)
    const { data: order1 } = await supabase
      .from('orders')
      .insert({
        customer_id: primaryCustomer,
        total_amount: Number(track1.price) + Number(track3.price),
        order_status: 'PAID',
        idempotency_key: 'seed-order-1',
      })
      .select()
      .single();

    if (order1) {
      await supabase.from('order_items').insert([
        {
          order_id: order1.id,
          music_id: track1.id,
          item_title: track1.title,
          quantity: 1,
          unit_price: track1.price,
          subtotal: track1.price,
        },
        {
          order_id: order1.id,
          music_id: track3.id,
          item_title: track3.title,
          quantity: 1,
          unit_price: track3.price,
          subtotal: track3.price,
        },
      ]);
      await supabase.from('payments').insert({
        order_id: order1.id,
        amount: order1.total_amount,
        payment_method: 'SIMULATED_UPI',
        transaction_reference: 'MV-SIM-SEED-1001',
        payment_status: 'SUCCESS',
      });
      await supabase.from('purchased_music').insert([
        { customer_id: primaryCustomer, order_id: order1.id, music_id: track1.id },
        { customer_id: primaryCustomer, order_id: order1.id, music_id: track3.id },
      ]);
    }

    // Order 2: Failed payment sample for primary customer
    const { data: order2 } = await supabase
      .from('orders')
      .insert({
        customer_id: primaryCustomer,
        total_amount: Number(track2.price),
        order_status: 'PAYMENT_FAILED',
        idempotency_key: 'seed-order-2',
      })
      .select()
      .single();

    if (order2) {
      await supabase.from('order_items').insert({
        order_id: order2.id,
        music_id: track2.id,
        item_title: track2.title,
        quantity: 1,
        unit_price: track2.price,
        subtotal: track2.price,
      });
      await supabase.from('payments').insert({
        order_id: order2.id,
        amount: order2.total_amount,
        payment_method: 'SIMULATED_CARD',
        transaction_reference: 'MV-SIM-SEED-1002-FAIL',
        payment_status: 'FAILED',
      });
    }

    // Order 3: Paid order for second customer
    const { data: order3 } = await supabase
      .from('orders')
      .insert({
        customer_id: secondCustomer,
        total_amount: Number(track4.price) + Number(track5.price),
        order_status: 'COMPLETED',
        idempotency_key: 'seed-order-3',
      })
      .select()
      .single();

    if (order3) {
      await supabase.from('order_items').insert([
        {
          order_id: order3.id,
          music_id: track4.id,
          item_title: track4.title,
          quantity: 1,
          unit_price: track4.price,
          subtotal: track4.price,
        },
        {
          order_id: order3.id,
          music_id: track5.id,
          item_title: track5.title,
          quantity: 1,
          unit_price: track5.price,
          subtotal: track5.price,
        },
      ]);
      await supabase.from('payments').insert({
        order_id: order3.id,
        amount: order3.total_amount,
        payment_method: 'SIMULATED_NETBANKING',
        transaction_reference: 'MV-SIM-SEED-1003',
        payment_status: 'SUCCESS',
      });
      await supabase.from('purchased_music').insert([
        { customer_id: secondCustomer, order_id: order3.id, music_id: track4.id },
        { customer_id: secondCustomer, order_id: order3.id, music_id: track5.id },
      ]);
    }

    // Order 4: Pending order for third customer
    const { data: order4 } = await supabase
      .from('orders')
      .insert({
        customer_id: thirdCustomer,
        total_amount: Number(track2.price),
        order_status: 'PENDING_PAYMENT',
        idempotency_key: 'seed-order-4',
      })
      .select()
      .single();

    if (order4) {
      await supabase.from('order_items').insert({
        order_id: order4.id,
        music_id: track2.id,
        item_title: track2.title,
        quantity: 1,
        unit_price: track2.price,
        subtotal: track2.price,
      });
    }
  }

  console.log('--- Seed complete! ---');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
