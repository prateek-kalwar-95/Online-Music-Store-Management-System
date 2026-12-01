import { Disc3, Database, Lock, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 text-purple-400 font-medium text-sm">
          <Disc3 className="h-4 w-4" /> Academic Software Engineering Project
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-4xl">
          About MusicVault (OMSMS)
        </h1>
        <p className="text-zinc-400 leading-relaxed">
          The Online Music Store Management System (OMSMS), branded as MusicVault, is a three-tier full-stack digital music marketplace built with React, TypeScript, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage, RPC, and Edge Functions).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-purple-400" /> DFD & SRS Aligned Architecture
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-zinc-400">
            Implements all 8 functional modules from the SRS and Level 1/Level 2 Data Flow Diagrams: User Management (0.1), Music Catalog (0.2), Search & Browse (0.3), Persistent Shopping Cart (0.4), Atomic Order Management (0.5), Simulated Payment Processing (0.6), Authorized Music Delivery (0.7), and Admin Analytics (0.8).
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-purple-400" /> Row Level Security & RPC
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-zinc-400">
            PostgreSQL Row Level Security protects all customer, cart, order, payment, and entitlement rows. Prices, order totals, payment verification, and entitlements are computed strictly on the backend.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShoppingBag className="h-4 w-4 text-purple-400" /> Demo Payment Gateway
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-zinc-400">
            Payments are simulated through the <code className="text-zinc-200">process-payment</code> Edge Function and <code className="text-zinc-200">finalize_simulated_payment</code> PostgreSQL function for academic demonstration without real money.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-purple-400" /> Authorized Private Audio Delivery
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-zinc-400">
            Full audio tracks reside in a private Supabase Storage bucket (<code className="text-zinc-200">music-files</code>) and are delivered only via short-lived signed URLs issued by the <code className="text-zinc-200">download-music</code> Edge Function after verifying purchase entitlement.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
