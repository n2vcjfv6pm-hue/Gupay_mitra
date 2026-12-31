
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function HapusKostumButton({
  id,
  kode,
}: {
  id: string;
  kode: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);

  async function hapus() {
    const yakin = window.confirm(
      `Hapus kostum ${kode} secara permanen? Tindakan ini tidak dapat dibatalkan.`
    );

    if (!yakin) return;

    setLoading(true);

    try {
      // Periksa apakah kostum pernah digunakan dalam transaksi
      const { data: detail, error: cekError } = await supabase
        .from('detail_penyewaan')
        .select('id')
        .eq('kostum_id', id)
        .limit(1);

      if (cekError) throw cekError;

      if (detail && detail.length > 0) {
        window.alert(
          'Kostum tidak dapat dihapus karena sudah tercatat dalam transaksi. Silakan nonaktifkan kostum melalui menu Edit.'
        );
        return;
      }

      const { error } = await supabase
        .from('kostum')
        .delete()
        .eq('id', id);

      if (error) throw error;

      window.alert(`Kostum ${kode} berhasil dihapus.`);
      router.refresh();
    } catch (error: any) {
      console.error('Gagal menghapus kostum:', error);

      window.alert(
        error?.message || 'Terjadi kesalahan saat menghapus kostum.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={hapus}
      disabled={loading}
      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
    >
      {loading ? 'Menghapus...' : 'Hapus'}
    </button>
  );
}
