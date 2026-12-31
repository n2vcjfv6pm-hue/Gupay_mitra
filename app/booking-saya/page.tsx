import Link from 'next/link';
import Navbar from '@/components/Navbar';
import TabelPenyewaan from '@/components/TabelPenyewaan';
import { createClient } from '@/lib/supabase/server';
import type { Penyewaan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function BookingSayaPage() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('v_penyewaan')
    .select('*')
    .eq('user_id', auth.user?.id || '')
    .order('tanggal_sewa', { ascending: false });

  const daftar = (data || []) as Penyewaan[];

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="page-heading">Booking saya</h1>
            <p className="text-sm text-slate-500">{auth.user?.email}</p>
          </div>
          <Link href="/booking" className="btn-primary">Booking Baru</Link>
        </div>
        <TabelPenyewaan data={daftar} />
      </main>
    </div>
  );
}
