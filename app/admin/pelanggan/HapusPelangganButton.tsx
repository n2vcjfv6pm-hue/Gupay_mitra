'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { hapusPelanggan } from './actions';

export default function HapusPelangganButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (!window.confirm('Yakin ingin menghapus pelanggan ini?')) return;

    setLoading(true);

    try {
      const result = await hapusPelanggan(id);
      window.alert(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch {
      window.alert('Terjadi kesalahan saat menghapus pelanggan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? 'Menghapus...' : 'Hapus'}
    </button>
  );
}
