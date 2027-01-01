
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type Kostum = {
  id: string;
  kode: string;
  nama_label: string | null;
  ukuran: string | null;
  warna: string | null;
  kondisi: string | null;
  harga_sewa: number | null;
  nama_kostum: string | null;
  kategori: string | null;
  aktif: boolean;
  status_ketersediaan: string | null;
};

export default function InventarisPage() {
  const supabase = createClient();

  const [kostum, setKostum] = useState<Kostum[]>([]);
  const [loading, setLoading] = useState(true);
  const [menghapus, setMenghapus] = useState<string | null>(null);
  const [kataKunci, setKataKunci] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [pesan, setPesan] = useState('');

  async function muatData() {
    setLoading(true);

    const { data, error } = await supabase
      .from('v_ketersediaan_kostum')
      .select('*')
      .order('kode', { ascending: true });

    if (error) {
      setPesan('Gagal memuat inventaris: ' + error.message);
      setKostum([]);
    } else {
      setKostum((data || []) as Kostum[]);
      setPesan('');
    }

    setLoading(false);
  }

  useEffect(() => {
    muatData();
  }, []);

  async function hapusKostum(item: Kostum) {
    const yakin = window.confirm(
      `Hapus kostum ${item.kode} secara permanen?`
    );

    if (!yakin) return;

    setMenghapus(item.id);

    try {
      const { data: riwayat, error: cekError } = await supabase
        .from('detail_penyewaan')
        .select('id')
        .eq('kostum_id', item.id)
        .limit(1);

      if (cekError) throw cekError;

      if (riwayat && riwayat.length > 0) {
        window.alert(
          'Kostum sudah memiliki riwayat transaksi. Silakan nonaktifkan melalui menu Edit.'
        );
        return;
      }

      const { error } = await supabase
        .from('kostum')
        .delete()
        .eq('id', item.id);

      if (error) throw error;

      window.alert('Kostum berhasil dihapus.');
      await muatData();
    } catch (error: any) {
      window.alert('Gagal menghapus: ' + error.message);
    } finally {
      setMenghapus(null);
    }
  }

  const daftarTampil = kostum.filter((item) => {
    const cari = kataKunci.toLowerCase();

    const cocokKata =
      (item.kode || '').toLowerCase().includes(cari) ||
      (item.nama_label || '').toLowerCase().includes(cari) ||
      (item.nama_kostum || '').toLowerCase().includes(cari) ||
      (item.kategori || '').toLowerCase().includes(cari);

    const status = (item.status_ketersediaan || '').toLowerCase();

    const cocokStatus =
      filterStatus === 'Semua' ||
      (filterStatus === 'Tersedia' && status.includes('tersedia')) ||
      (filterStatus === 'Disewa' && status.includes('sewa')) ||
      (filterStatus === 'Nonaktif' && !item.aktif);

    return cocokKata && cocokStatus;
  });

  const total = kostum.length;
  const tersedia = kostum.filter(
    (item) =>
      item.aktif &&
      (item.status_ketersediaan || '').toLowerCase().includes('tersedia')
  ).length;
  const disewa = kostum.filter((item) =>
    (item.status_ketersediaan || '').toLowerCase().includes('sewa')
  ).length;
  const nonaktif = kostum.filter((item) => !item.aktif).length;
  const ringkasanJenis = Array.from(
    kostum.reduce((map, item) => {
      const nama = item.nama_kostum || item.nama_label || 'Kostum tanpa nama';
      const kunci = [nama, item.kategori || '', item.ukuran || '', item.warna || ''].join('|');
      const status = (item.status_ketersediaan || '').toLowerCase();

      const data = map.get(kunci) || {
        nama,
        kategori: item.kategori || 'Tanpa kategori',
        ukuran: item.ukuran || '-',
        warna: item.warna || '-',
        total: 0,
        tersedia: 0,
        disewa: 0,
        pengecekan: 0,
      };

      data.total += 1;
      if (item.aktif && status.includes('tersedia')) data.tersedia += 1;
      else if (status.includes('sewa')) data.disewa += 1;
      else if (status.includes('pengecekan')) data.pengecekan += 1;

      map.set(kunci, data);
      return map;
    }, new Map())
  ).map(([_, data]) => data).sort((a, b) => a.nama.localeCompare(b.nama));


  const rupiah = (nilai: number | null) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(nilai || 0);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-slate-500">
              Manajemen Gupay Mitra
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Inventaris Kostum
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Kelola data, kondisi, dan ketersediaan kostum.
            </p>
          </div>

          <Link
            href="/admin/inventaris/baru"
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
          >
            + Tambah Kostum
          </Link>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Total Kostum', value: total },
            { label: 'Tersedia', value: tersedia },
            { label: 'Sedang Disewa', value: disewa },
            { label: 'Nonaktif', value: nonaktif },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>


        <section className="mb-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold">Jumlah Barang per Jenis Kostum</h2>
            <p className="text-sm text-slate-500">Jumlah dihitung otomatis dari unit kostum yang terdaftar.</p>
          </div>

          {ringkasanJenis.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              Belum ada data kostum.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ringkasanJenis.map((item) => (
                <div key={[item.nama, item.kategori, item.ukuran, item.warna].join('|')}
                  className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.nama}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.kategori}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Ukuran: {item.ukuran} · Warna: {item.warna}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 px-3 py-2 text-center text-white">
                      <p className="text-xl font-bold">{item.total}</p>
                      <p className="text-[10px]">Barang</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
                    <div><p className="font-bold text-green-700">{item.tersedia}</p><p className="text-slate-500">Tersedia</p></div>
                    <div><p className="font-bold text-amber-700">{item.disewa}</p><p className="text-slate-500">Disewa</p></div>
                    <div><p className="font-bold text-red-700">{item.pengecekan}</p><p className="text-slate-500">Pengecekan</p></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Daftar Kostum</h2>
              <p className="mt-1 text-xs text-slate-500">
                {daftarTampil.length} data ditampilkan
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                placeholder="Cari kode atau nama kostum..."
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-500"
              />

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none"
              >
                <option value="Semua">Semua Status</option>
                <option value="Tersedia">Tersedia</option>
                <option value="Disewa">Disewa</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {pesan && (
            <div className="m-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {pesan}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Memuat data inventaris...
            </div>
          ) : daftarTampil.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-medium text-slate-700">
                Belum ada data kostum.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Tambahkan kostum untuk mulai mengelola inventaris.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Kode</th>
                    <th className="px-5 py-4">Nama Kostum</th>
                    <th className="px-5 py-4">Ukuran</th>
                    <th className="px-5 py-4">Warna</th>
                    <th className="px-5 py-4">Harga Sewa</th>
                    <th className="px-5 py-4">Kondisi</th>
                    <th className="px-5 py-4">Ketersediaan</th>
                    <th className="px-5 py-4 text-right">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {daftarTampil.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold">
                        {item.kode}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {item.nama_label || item.nama_kostum || '-'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.kategori || 'Tanpa kategori'}
                        </p>
                      </td>
                      <td className="px-5 py-4">{item.ukuran || '-'}</td>
                      <td className="px-5 py-4">{item.warna || '-'}</td>
                      <td className="whitespace-nowrap px-5 py-4">
                        {rupiah(item.harga_sewa)}
                      </td>
                      <td className="px-5 py-4">{item.kondisi || '-'}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          !item.aktif
                            ? 'bg-slate-100 text-slate-600'
                            : (item.status_ketersediaan || '').toLowerCase().includes('tersedia')
                            ? 'bg-green-50 text-green-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {!item.aktif ? 'Nonaktif' : item.status_ketersediaan || 'Tidak diketahui'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Link
                            href={`/admin/inventaris/${item.id}/edit`}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-100"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => hapusKostum(item)}
                            disabled={menghapus === item.id}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {menghapus === item.id ? 'Menghapus...' : 'Hapus'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
