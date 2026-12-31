
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function AksiPenyewaan({
  id,
}: {
  id: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);

  async function hapusTransaksi() {
    const yakin = window.confirm(
      'Hapus transaksi ini beserta seluruh pembayaran dan detail penyewaannya? Tindakan ini tidak dapat dibatalkan.'
    );

    if (!yakin) return;

    setLoading(true);

    const { error } = await supabase.rpc(
      'hapus_transaksi_penyewaan',
      { p_transaksi_id: id }
    );

    setLoading(false);

    if (error) {
      window.alert(error.message);
      return;
    }

    window.alert('Transaksi berhasil dihapus.');
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/admin/penyewaan/${id}`}
        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        Detail
      </Link>
      <Link
        href={`/admin/penyewaan/${id}/edit`}
        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        Edit
      </Link>

      <button
        type="button"
        onClick={hapusTransaksi}
        disabled={loading}
        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        {loading ? 'Menghapus...' : 'Hapus'}
      </button>
    </div>
  );
}
