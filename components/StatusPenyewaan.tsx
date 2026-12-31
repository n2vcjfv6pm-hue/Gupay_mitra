'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const pilihanStatus = [
  { value: 'draft', label: 'Draft' },
  { value: 'booking', label: 'Booking' },
  { value: 'dikonfirmasi', label: 'Dikonfirmasi' },
  { value: 'disewa', label: 'Disewa' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
];

export default function StatusPenyewaan({
  id,
  statusAwal,
}: {
  id: string;
  statusAwal: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(statusAwal || 'booking');
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState('');

  async function ubahStatus(statusBaru: string) {
    if (statusBaru === status) return;

    setMenyimpan(true);
    setPesan('');

    const supabase = createClient();

    const { error } = await supabase
      .from('transaksi_penyewaan')
      .update({ status: statusBaru })
      .eq('id', id);

    if (error) {
      setPesan(error.message);
      setMenyimpan(false);
      return;
    }

    setStatus(statusBaru);
    setMenyimpan(false);
    router.refresh();
  }

  return (
    <div className="min-w-[150px]">
      <select
        value={status}
        disabled={menyimpan}
        onChange={(e) => ubahStatus(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-slate-500 disabled:opacity-50"
      >
        {pilihanStatus.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      {menyimpan && (
        <p className="mt-1 text-xs text-slate-400">Menyimpan...</p>
      )}

      {pesan && (
        <p className="mt-1 max-w-[200px] text-xs text-red-600">
          Gagal: {pesan}
        </p>
      )}
    </div>
  );
}
