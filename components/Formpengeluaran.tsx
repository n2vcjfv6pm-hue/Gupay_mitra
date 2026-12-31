
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Pengeluaran = {
  id: string;
  tanggal: string;
  kategori: string;
  keterangan: string | null;
  nominal: number;
};

const kategoriList = [
  'Operasional',
  'Perawatan Kostum',
  'Pembelian Kostum',
  'Transportasi',
  'Gaji',
  'Listrik dan Air',
  'Lainnya',
];

const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function FormPengeluaran({
  data = [],
}: {
  data?: Pengeluaran[];
}) {
  const router = useRouter();

  const [tanggal, setTanggal] = useState(
    new Date().toLocaleDateString('en-CA')
  );
  const [kategori, setKategori] = useState('Operasional');
  const [keterangan, setKeterangan] = useState('');
  const [nominal, setNominal] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');

  function mulaiEdit(item: Pengeluaran) {
    setEditId(item.id);
    setTanggal(item.tanggal);
    setKategori(item.kategori);
    setKeterangan(item.keterangan || '');
    setNominal(String(item.nominal));
    setPesan('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function batalEdit() {
    setEditId(null);
    setTanggal(new Date().toLocaleDateString('en-CA'));
    setKategori('Operasional');
    setKeterangan('');
    setNominal('');
    setPesan('');
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!nominal || Number(nominal) <= 0) {
      setPesan('Nominal harus lebih dari nol.');
      return;
    }

    setLoading(true);
    setPesan('');

    const supabase = createClient();

    const payload = {
      tanggal,
      kategori,
      keterangan: keterangan.trim() || null,
      nominal: Number(nominal),
    };

    const { error } = editId
      ? await supabase
          .from('pengeluaran')
          .update(payload)
          .eq('id', editId)
      : await supabase.from('pengeluaran').insert(payload);

    setLoading(false);

    if (error) {
      setPesan('Gagal menyimpan: ' + error.message);
      return;
    }

    setPesan(editId ? 'Pengeluaran berhasil diperbarui.' : 'Pengeluaran berhasil disimpan.');
    batalEdit();
    router.refresh();
  }

  async function hapus(item: Pengeluaran) {
    const yakin = window.confirm(
      `Hapus pengeluaran ${item.keterangan || item.kategori} sebesar ${rupiah(item.nominal)}?`
    );

    if (!yakin) return;

    setLoading(true);
    setPesan('');

    const supabase = createClient();

    const { error } = await supabase
      .from('pengeluaran')
      .delete()
      .eq('id', item.id);

    setLoading(false);

    if (error) {
      setPesan('Gagal menghapus: ' + error.message);
      return;
    }

    if (editId === item.id) batalEdit();

    setPesan('Pengeluaran berhasil dihapus.');
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={simpan}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div>
          <h2 className="font-bold text-slate-900">
            {editId ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {editId
              ? 'Perbarui informasi pengeluaran.'
              : 'Masukkan biaya operasional atau pengeluaran toko.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Tanggal
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            Kategori
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-3"
            >
              {kategoriList.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700 sm:col-span-2">
            Keterangan
            <input
              type="text"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Biaya laundry kostum"
              className="w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700 sm:col-span-2">
            Nominal (Rp)
            <input
              type="number"
              min="1"
              required
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              placeholder="Contoh: 150000"
              className="w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          </label>
        </div>

        {pesan && (
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            {pesan}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {loading
              ? 'Memproses...'
              : editId
                ? 'Simpan Perubahan'
                : 'Simpan Pengeluaran'}
          </button>

          {editId && (
            <button
              type="button"
              onClick={batalEdit}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">Daftar Pengeluaran</h2>
          <p className="mt-1 text-sm text-slate-500">
            {data.length} catatan pengeluaran.
          </p>
        </div>

        {data.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Belum ada pengeluaran.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {item.keterangan || item.kategori}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.tanggal} · {item.kategori}
                  </p>
                  <p className="mt-2 font-bold text-rose-600">
                    {rupiah(item.nominal)}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => mulaiEdit(item)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => hapus(item)}
                    className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
