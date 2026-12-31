'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { hapusPelangganMassal } from './actions';

type Pelanggan = {
  id: string;
  nama: string;
  no_hp?: string | null;
  alamat?: string | null;
  catatan?: string | null;
};

export default function PelangganTable({ rows }: { rows: Pelanggan[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const allSelected = rows.length > 0 && selected.length === rows.length;

  function toggleAll() {
    setSelected(allSelected ? [] : rows.map((r) => r.id));
  }

  function toggleOne(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function handleDelete() {
    if (!selected.length) return;

    const confirmed = window.confirm(
      `Yakin ingin menghapus ${selected.length} pelanggan yang dipilih? Pelanggan yang memiliki transaksi akan dilewati.`
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const result = await hapusPelangganMassal(selected);
      window.alert(result.message);
      setSelected([]);
      router.refresh();
    } catch {
      window.alert('Terjadi kesalahan saat menghapus pelanggan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <p className="font-semibold text-slate-900">
            {rows.length} pelanggan tercatat
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {selected.length} pelanggan dipilih
          </p>
        </div>

        <button
          type="button"
          onClick={handleDelete}
          disabled={selected.length === 0 || loading}
          className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? 'Menghapus...' : `Hapus Dipilih (${selected.length})`}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="w-12 px-5 py-4">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Pilih semua pelanggan"
                  className="h-4 w-4 cursor-pointer accent-rose-600"
                />
              </th>
              <th className="px-5 py-4">Nama</th>
              <th className="px-5 py-4">Nomor HP</th>
              <th className="px-5 py-4">Alamat</th>
              <th className="px-5 py-4">Catatan</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr
                key={r.id}
                className={`transition hover:bg-slate-50 ${selected.includes(r.id) ? 'bg-rose-50/60' : ''}`}
              >
                <td className="px-5 py-4">
                  <input
                    type="checkbox"
                    checked={selected.includes(r.id)}
                    onChange={() => toggleOne(r.id)}
                    aria-label={`Pilih ${r.nama}`}
                    className="h-4 w-4 cursor-pointer accent-rose-600"
                  />
                </td>
                <td className="px-5 py-4 font-semibold text-slate-900">{r.nama}</td>
                <td className="px-5 py-4">{r.no_hp || '-'}</td>
                <td className="px-5 py-4">{r.alamat || '-'}</td>
                <td className="px-5 py-4">{r.catatan || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!rows.length && (
        <p className="p-10 text-center text-sm text-slate-500">
          Belum ada pelanggan.
        </p>
      )}
    </section>
  );
}
