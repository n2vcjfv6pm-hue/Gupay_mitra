'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type Kostum = {
  id: string;
  kode: string;
  nama_label: string | null;
  nama_kostum: string;
  ukuran: string | null;
  harga_sewa: number;
  aktif: boolean;
  status_ketersediaan: string;
};

type Detail = {
  id: string;
  kostum_id: string;
  harga_sewa: number;
  subtotal: number;
};

type Pilihan = {
  detail_id?: string;
  kostum_id: string;
  harga_sewa: number;
};

type Props = {
  transaksi: any;
  pelanggan: any;
  detailAwal: Detail[];
  inventarisAwal: Kostum[];
  sudahDibayar: number;
  adaRiwayatPengembalian: boolean;
};

const field =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100';

const rupiah = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(angka || 0);

export default function FormEditPenyewaan({
  transaksi,
  pelanggan,
  detailAwal,
  inventarisAwal,
  sudahDibayar,
  adaRiwayatPengembalian,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [nama, setNama] = useState(pelanggan.nama || '');
  const [noHp, setNoHp] = useState(pelanggan.no_hp || '');
  const [alamat, setAlamat] = useState(pelanggan.alamat || '');

  const [tanggalSewa, setTanggalSewa] = useState(
    String(transaksi.tanggal_sewa || '').slice(0, 10)
  );
  const [jatuhTempo, setJatuhTempo] = useState(
    String(transaksi.jatuh_tempo || '').slice(0, 10)
  );

  const [status, setStatus] = useState(transaksi.status || 'booking');
  const [diskon, setDiskon] = useState(String(transaksi.diskon || 0));
  const [catatan, setCatatan] = useState(transaksi.catatan || '');

  const [daftarKostum] = useState<Kostum[]>(inventarisAwal);

  const [pilihan, setPilihan] = useState<Pilihan[]>(
    detailAwal.map((item) => ({
      detail_id: item.id,
      kostum_id: item.kostum_id,
      harga_sewa: Number(item.harga_sewa) || 0,
    }))
  );

  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);

  const subtotal = useMemo(
    () =>
      pilihan.reduce(
        (total, item) => total + Math.max(0, Number(item.harga_sewa) || 0),
        0
      ),
    [pilihan]
  );

  const nilaiDiskon = Math.max(0, Number(diskon) || 0);
  const total = Math.max(0, subtotal - nilaiDiskon);

  const formatKostum = (item: Kostum | undefined) => {
    if (!item) return 'Kostum tidak ditemukan';
    return item.nama_kostum || item.nama_label || item.kode;
  };

  function tambahKostum(id: string) {
    const item = daftarKostum.find((kostum) => kostum.id === id);

    if (!item || pilihan.some((p) => p.kostum_id === id)) return;

    if (!item.aktif || item.status_ketersediaan !== 'tersedia') {
      setPesan('Kostum ini belum tersedia untuk disewa.');
      return;
    }

    setPilihan((lama) => [
      ...lama,
      {
        kostum_id: item.id,
        harga_sewa: Number(item.harga_sewa) || 0,
      },
    ]);

    setPesan('');
  }

  function ubahHarga(id: string, harga: number) {
    setPilihan((lama) =>
      lama.map((item) =>
        item.kostum_id === id
          ? { ...item, harga_sewa: Math.max(0, harga) }
          : item
      )
    );
  }

  function hapusKostum(id: string) {
    if (adaRiwayatPengembalian) {
      setPesan(
        'Kostum tidak dapat dihapus atau diganti karena transaksi memiliki riwayat pengembalian.'
      );
      return;
    }

    setPilihan((lama) => lama.filter((item) => item.kostum_id !== id));
    setPesan('');
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPesan('');

    if (!nama.trim() || !noHp.trim()) {
      setPesan('Nama pelanggan dan nomor WhatsApp wajib diisi.');
      return;
    }

    if (!tanggalSewa || !jatuhTempo || jatuhTempo < tanggalSewa) {
      setPesan('Jatuh tempo tidak boleh sebelum tanggal sewa.');
      return;
    }

    if (pilihan.length === 0) {
      setPesan('Pilih minimal satu kostum.');
      return;
    }

    if (pilihan.some((item) => !Number.isFinite(item.harga_sewa) || item.harga_sewa < 0)) {
      setPesan('Harga kostum tidak valid.');
      return;
    }

    if (nilaiDiskon > subtotal) {
      setPesan('Diskon tidak boleh lebih besar dari subtotal.');
      return;
    }

    if (total < sudahDibayar) {
      setPesan(
        `Total baru (${rupiah(total)}) tidak boleh lebih kecil dari pembayaran yang sudah diterima (${rupiah(sudahDibayar)}).`
      );
      return;
    }

    if (adaRiwayatPengembalian) {
      const awal = detailAwal.map((item) => item.kostum_id).sort();
      const sekarang = pilihan.map((item) => item.kostum_id).sort();

      if (JSON.stringify(awal) !== JSON.stringify(sekarang)) {
        setPesan(
          'Daftar kostum tidak dapat diubah karena transaksi sudah memiliki riwayat pengembalian.'
        );
        return;
      }
    }

    setLoading(true);

    try {
      // Pastikan kostum baru masih tersedia saat tombol Simpan ditekan.
      const idBaru = pilihan
        .filter((item) => !detailAwal.some((lama) => lama.kostum_id === item.kostum_id))
        .map((item) => item.kostum_id);

      if (idBaru.length > 0) {
        const { data: statusKostum, error: cekError } = await supabase
          .from('v_ketersediaan_kostum')
          .select('id, aktif, status_ketersediaan')
          .in('id', idBaru);

        if (cekError) throw cekError;

        for (const id of idBaru) {
          const item = statusKostum?.find((kostum) => kostum.id === id);

          if (!item || !item.aktif || item.status_ketersediaan !== 'tersedia') {
            throw new Error('Ada kostum yang baru saja disewa atau tidak lagi tersedia. Muat ulang halaman.');
          }
        }
      }

      // 1. Perbarui pelanggan.
      const { error: pelangganError } = await supabase
        .from('pelanggan')
        .update({
          nama: nama.trim(),
          no_hp: noHp.trim(),
          alamat: alamat.trim() || null,
        })
        .eq('id', pelanggan.id);

      if (pelangganError) throw pelangganError;

      // 2. Perbarui harga pada detail yang sudah ada.
      for (const item of pilihan.filter((p) => p.detail_id)) {
        const { error } = await supabase
          .from('detail_penyewaan')
          .update({
            harga_sewa: item.harga_sewa,
            subtotal: item.harga_sewa,
          })
          .eq('id', item.detail_id)
          .eq('transaksi_id', transaksi.id);

        if (error) throw error;
      }

      // 3. Tambahkan kostum baru.
      const detailBaru = pilihan
        .filter((item) => !item.detail_id)
        .map((item) => ({
          transaksi_id: transaksi.id,
          kostum_id: item.kostum_id,
          harga_sewa: item.harga_sewa,
          subtotal: item.harga_sewa,
        }));

      if (detailBaru.length > 0) {
        const { error } = await supabase
          .from('detail_penyewaan')
          .insert(detailBaru);

        if (error) throw error;
      }

      // 4. Hapus detail kostum yang sudah dilepas dari pilihan.
      const idDipilih = pilihan.map((item) => item.kostum_id);
      const idDihapus = detailAwal
        .filter((item) => !idDipilih.includes(item.kostum_id))
        .map((item) => item.id);

      if (idDihapus.length > 0) {
        if (adaRiwayatPengembalian) {
          throw new Error('Penghapusan kostum diblokir karena ada riwayat pengembalian.');
        }

        const { error } = await supabase
          .from('detail_penyewaan')
          .delete()
          .in('id', idDihapus)
          .eq('transaksi_id', transaksi.id);

        if (error) throw error;
      }

      // 5. Perbarui transaksi utama. Pembayaran lama tidak disentuh.
      const { error: transaksiError } = await supabase
        .from('transaksi_penyewaan')
        .update({
          tanggal_sewa: tanggalSewa,
          jatuh_tempo: jatuhTempo,
          status,
          subtotal,
          diskon: nilaiDiskon,
          total,
          catatan: catatan.trim() || null,
        })
        .eq('id', transaksi.id);

      if (transaksiError) throw transaksiError;

      router.push('/admin/penyewaan');
      router.refresh();
    } catch (error: any) {
      console.error('GAGAL EDIT PENYEWAAN:', error);
      setPesan(error?.message || 'Gagal menyimpan perubahan.');
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={simpan}
      className="space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <Link
            href="/admin/penyewaan"
            className="text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            ← Kembali
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Edit Penyewaan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {transaksi.nomor_transaksi}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          Edit transaksi
        </span>
      </div>

      <section className="space-y-4">
        <h2 className="font-semibold text-slate-900">Data Pelanggan</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium">
            Nama pelanggan
            <input
              className={field}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </label>

          <label className="space-y-2 text-sm font-medium">
            Nomor WhatsApp
            <input
              className={field}
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              required
            />
          </label>

          <label className="space-y-2 text-sm font-medium sm:col-span-2">
            Alamat
            <textarea
              className={field}
              rows={2}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="font-semibold text-slate-900">Kostum yang Disewa</h2>

        {adaRiwayatPengembalian && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            Transaksi ini memiliki riwayat pengembalian. Kostum tidak dapat ditambah, diganti, atau dihapus.
          </p>
        )}

        <select
          className={field}
          value=""
          disabled={adaRiwayatPengembalian}
          onChange={(e) => tambahKostum(e.target.value)}
        >
          <option value="">Pilih kostum untuk ditambahkan</option>

          {daftarKostum.map((item) => {
            const sudahDipilih = pilihan.some((p) => p.kostum_id === item.id);
            const tersedia =
              item.aktif && item.status_ketersediaan === 'tersedia';

            return (
              <option
                key={item.id}
                value={item.id}
                disabled={!tersedia || sudahDipilih}
              >
                {item.kode} — {formatKostum(item)}
                {item.ukuran ? ` (${item.ukuran})` : ''}
                {' — '}
                {item.status_ketersediaan}
              </option>
            );
          })}
        </select>

        {pilihan.map((item) => {
          const barang = daftarKostum.find((k) => k.id === item.kostum_id);

          return (
            <div
              key={item.kostum_id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800">
                  {formatKostum(barang)}
                </p>
                <p className="text-xs text-slate-500">
                  {barang?.kode || item.kostum_id}
                  {barang?.ukuran ? ` · ${barang.ukuran}` : ''}
                  {item.detail_id ? ' · Kostum transaksi saat ini' : ' · Kostum baru'}
                </p>
              </div>

              <div className="w-36">
                <label className="mb-1 block text-xs text-slate-500">
                  Harga sewa (Rp)
                </label>
                <input
                  className={field}
                  type="number"
                  min="0"
                  value={item.harga_sewa}
                  onChange={(e) =>
                    ubahHarga(item.kostum_id, Number(e.target.value))
                  }
                />
              </div>

              <button
                type="button"
                disabled={adaRiwayatPengembalian || loading}
                onClick={() => hapusKostum(item.kostum_id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Hapus
              </button>
            </div>
          );
        })}

        {pilihan.length === 0 && (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Belum ada kostum yang dipilih.
          </p>
        )}
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="font-semibold text-slate-900">Jadwal dan Status</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium">
            Tanggal sewa
            <input
              className={field}
              type="date"
              value={tanggalSewa}
              onChange={(e) => setTanggalSewa(e.target.value)}
              required
            />
          </label>

          <label className="space-y-2 text-sm font-medium">
            Jatuh tempo
            <input
              className={field}
              type="date"
              min={tanggalSewa}
              value={jatuhTempo}
              onChange={(e) => setJatuhTempo(e.target.value)}
              required
            />
          </label>

          <label className="space-y-2 text-sm font-medium">
            Status transaksi
            <select
              className={field}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="booking">Booking</option>
              <option value="dikonfirmasi">Dikonfirmasi</option>
              <option value="disewa">Disewa</option>
              <option value="selesai">Selesai</option>
              <option value="dibatalkan">Dibatalkan</option>
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium">
            Diskon (Rp)
            <input
              className={field}
              type="number"
              min="0"
              value={diskon}
              onChange={(e) => setDiskon(e.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="space-y-3 border-t border-slate-100 pt-5">
        <h2 className="font-semibold text-slate-900">Ringkasan Pembayaran</h2>

        <div className="rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal kostum</span>
            <b>{rupiah(subtotal)}</b>
          </div>

          <div className="mt-2 flex justify-between">
            <span className="text-slate-500">Diskon</span>
            <b>{rupiah(nilaiDiskon)}</b>
          </div>

          <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
            <span className="font-semibold">Total penyewaan</span>
            <b className="text-lg">{rupiah(total)}</b>
          </div>

          <div className="mt-3 flex justify-between">
            <span className="text-slate-500">Sudah dibayar</span>
            <b>{rupiah(sudahDibayar)}</b>
          </div>

          <div className="mt-2 flex justify-between">
            <span className="text-slate-500">Sisa tagihan</span>
            <b className="text-blue-700">{rupiah(total - sudahDibayar)}</b>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Pembayaran yang sudah tercatat tidak diubah oleh formulir ini.
          </p>
        </div>
      </section>

      <section className="border-t border-slate-100 pt-5">
        <label className="mb-2 block text-sm font-medium">Catatan</label>
        <textarea
          className={field}
          rows={3}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
        />
      </section>

      {pesan && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {pesan}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
        <Link
          href="/admin/penyewaan"
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
        >
          Batal
        </Link>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </form>
  );
}
