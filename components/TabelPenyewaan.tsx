'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Penyewaan } from '@/lib/types';
import { rupiah, tanggal } from '@/lib/format';
import Badge from './Badge';

function labelBayar(s: string) {
  if (s === 'lunas') return { teks: 'Lunas', warna: 'green' as const };
  if (s === 'dp') return { teks: 'DP', warna: 'amber' as const };
  return { teks: 'Belum bayar', warna: 'red' as const };
}

function labelBarang(s: string) {
  if (s === 'kembali') return { teks: 'Kembali', warna: 'green' as const };
  if (s === 'disewa') return { teks: 'Disewa', warna: 'blue' as const };
  return { teks: 'Booking', warna: 'slate' as const };
}

export default function TabelPenyewaan({
  data,
  tampilkanAksi = false,
}: {
  data: Penyewaan[];
  tampilkanAksi?: boolean;
}) {
  const [cari, setCari] = useState('');
  const [filterBarang, setFilterBarang] = useState('');
  const [filterBayar, setFilterBayar] = useState('');

  const hasil = useMemo(() => {
    const kata = cari.toLowerCase().trim();
    return data.filter((r) => {
      const cocokKata =
        !kata ||
        r.nama_penyewa.toLowerCase().includes(kata) ||
        r.no_hp.toLowerCase().includes(kata) ||
        r.nama_barang.toLowerCase().includes(kata);
      const cocokBarang = !filterBarang || r.status_barang === filterBarang;
      const cocokBayar = !filterBayar || r.status_pembayaran === filterBayar;
      return cocokKata && cocokBarang && cocokBayar;
    });
  }, [data, cari, filterBarang, filterBayar]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input
          className="input max-w-xs"
          placeholder="Cari nama, no HP, atau barang..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
        <select className="input max-w-[160px]" value={filterBarang} onChange={(e) => setFilterBarang(e.target.value)}>
          <option value="">Semua status barang</option>
          <option value="booking">Booking</option>
          <option value="disewa">Disewa</option>
          <option value="kembali">Kembali</option>
        </select>
        <select className="input max-w-[160px]" value={filterBayar} onChange={(e) => setFilterBayar(e.target.value)}>
          <option value="">Semua pembayaran</option>
          <option value="belum_bayar">Belum bayar</option>
          <option value="dp">DP</option>
          <option value="lunas">Lunas</option>
        </select>
        <span className="ml-auto self-center text-sm text-slate-500">
          {hasil.length} dari {data.length} data
        </span>
      </div>

      <div className="table-wrap">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2">No</th>
              <th className="px-3 py-2">Nama Penyewaan</th>
              <th className="px-3 py-2">No/HP</th>
              <th className="px-3 py-2">Nama Barang</th>
              <th className="px-3 py-2">Tgl Booking</th>
              <th className="px-3 py-2">Tgl Sewa</th>
              <th className="px-3 py-2">Jatuh Tempo</th>
              <th className="px-3 py-2">Tgl Pengembalian</th>
              <th className="px-3 py-2">Total Sewa</th>
              <th className="px-3 py-2">Status Pembayaran</th>
              <th className="px-3 py-2">Tgl DP Diterima</th>
              <th className="px-3 py-2">Status Barang</th>
              <th className="px-3 py-2">Status Pengembalian</th>
              <th className="px-3 py-2">Terlambat</th>
              <th className="px-3 py-2">Keterangan</th>
              {tampilkanAksi && <th className="px-3 py-2">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {hasil.length === 0 && (
              <tr>
                <td colSpan={tampilkanAksi ? 16 : 15} className="px-3 py-6 text-center text-slate-400">
                  Belum ada data.
                </td>
              </tr>
            )}
            {hasil.map((r) => {
              const bayar = labelBayar(r.status_pembayaran);
              const barang = labelBarang(r.status_barang);
              return (
                <tr key={r.id} className="align-top hover:bg-slate-50">
                  <td className="px-3 py-2 text-slate-500">{r.no}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">{r.nama_penyewa}</td>
                  <td className="px-3 py-2">{r.no_hp}</td>
                  <td className="px-3 py-2">{r.nama_barang}</td>
                  <td className="px-3 py-2">{tanggal(r.tanggal_booking)}</td>
                  <td className="px-3 py-2">{tanggal(r.tanggal_sewa)}</td>
                  <td className="px-3 py-2">{tanggal(r.jatuh_tempo)}</td>
                  <td className="px-3 py-2">{tanggal(r.tanggal_pengembalian)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{rupiah(r.total_sewa)}</td>
                  <td className="px-3 py-2">
                    <Badge teks={bayar.teks} warna={bayar.warna} />
                    {r.status_pembayaran === 'dp' && r.nominal_dp > 0 && (
                      <div className="mt-1 text-xs text-slate-500">DP {rupiah(r.nominal_dp)}</div>
                    )}
                  </td>
                  <td className="px-3 py-2">{tanggal(r.tanggal_dp_diterima)}</td>
                  <td className="px-3 py-2">
                    <Badge teks={barang.teks} warna={barang.warna} />
                  </td>
                  <td className="px-3 py-2">
                    {r.status_pengembalian === 'sudah_kembali' ? 'Sudah kembali' : 'Belum kembali'}
                  </td>
                  <td className="px-3 py-2">
                    {r.terlambat_hari > 0 ? (
                      <Badge teks={r.terlambat_hari + ' hari'} warna="red" />
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{r.keterangan || '-'}</td>
                  {tampilkanAksi && (
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Link href={'/admin/penyewaan/' + r.id} className="text-sm font-semibold text-slate-900 underline">
                        Detail
                      </Link>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
