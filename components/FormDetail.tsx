
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Penyewaan } from '@/lib/types';

type TemplateWhatsApp = 'konfirmasi' | 'tagihan' | 'pengembalian';

export default function FormDetail({
  awal,
  dendaAwal,
}: {
  awal: Penyewaan;
  dendaAwal: number;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [nama, setNama] = useState(awal.nama_penyewa);
  const [hp, setHp] = useState(awal.no_hp);
  const [barang, setBarang] = useState(awal.nama_barang);
  const [tglBooking, setTglBooking] = useState(awal.tanggal_booking);
  const [tglSewa, setTglSewa] = useState(awal.tanggal_sewa);
  const [jatuhTempo, setJatuhTempo] = useState(awal.jatuh_tempo);
  const [tglKembali, setTglKembali] = useState(
    awal.tanggal_pengembalian || ''
  );
  const [total, setTotal] = useState(String(awal.total_sewa ?? 0));
  const [dp, setDp] = useState(String(awal.nominal_dp ?? 0));
  const [tglDp, setTglDp] = useState(awal.tanggal_dp_diterima || '');
  const [statusBayar, setStatusBayar] = useState(awal.status_pembayaran);
  const [statusBarang, setStatusBarang] = useState(awal.status_barang);
  const [statusKembali, setStatusKembali] = useState(
    awal.status_pengembalian
  );
  const [keterangan, setKeterangan] = useState(awal.keterangan || '');

  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);
  const [denda, setDenda] = useState(dendaAwal);

  const [template, setTemplate] = useState<TemplateWhatsApp>('konfirmasi');
  const [isiPesan, setIsiPesan] = useState('');

  const sisaPembayaran = Math.max(
    0,
    Number(total || 0) - Number(dp || 0)
  );

  function formatRupiah(angka: number) {
    return 'Rp ' + angka.toLocaleString('id-ID');
  }

  function formatTanggal(value: string) {
    if (!value) return '-';

    return new Date(value + 'T00:00:00').toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function buatPesan(jenis: TemplateWhatsApp) {
    let hasil = '';

    if (jenis === 'konfirmasi') {
      hasil = `Halo ${nama}, kami dari Gupay Mitra.

Kami ingin mengonfirmasi penyewaan kostum Anda.

Nama: ${nama}
Barang: ${barang}
Tanggal sewa: ${formatTanggal(tglSewa)}
Jatuh tempo: ${formatTanggal(jatuhTempo)}
Total biaya: ${formatRupiah(Number(total || 0))}
DP: ${formatRupiah(Number(dp || 0))}

Terima kasih telah menggunakan layanan Gupay Mitra.`;
    }

    if (jenis === 'tagihan') {
      hasil = `Halo ${nama}, kami dari Gupay Mitra.

Berikut informasi pembayaran penyewaan Anda:

Barang: ${barang}
Total sewa: ${formatRupiah(Number(total || 0))}
DP diterima: ${formatRupiah(Number(dp || 0))}
Sisa pembayaran: ${formatRupiah(sisaPembayaran)}

Status pembayaran: ${statusBayar.replace('_', ' ')}

Mohon melakukan pembayaran sesuai kesepakatan. Terima kasih.`;
    }

    if (jenis === 'pengembalian') {
      hasil = `Halo ${nama}, kami dari Gupay Mitra.

Kami ingin mengingatkan jadwal pengembalian barang sewaan Anda.

Barang: ${barang}
Tanggal jatuh tempo: ${formatTanggal(jatuhTempo)}

Mohon mengembalikan barang sesuai jadwal yang telah disepakati.

Terima kasih.`;
    }

    setTemplate(jenis);
    setIsiPesan(hasil);
  }

  function bukaWhatsApp() {
    const nomor = hp.replace(/\D/g, '');
    let nomorFinal = nomor;

    if (nomorFinal.startsWith('0')) {
      nomorFinal = '62' + nomorFinal.slice(1);
    } else if (nomorFinal.startsWith('8')) {
      nomorFinal = '62' + nomorFinal;
    }

    if (!nomorFinal || nomorFinal.length < 10) {
      setPesan('Gagal: Nomor WhatsApp pelanggan tidak valid.');
      return;
    }

    if (!isiPesan.trim()) {
      setPesan('Gagal: Silakan pilih atau tulis pesan WhatsApp.');
      return;
    }

    const url =
      'https://wa.me/' +
      nomorFinal +
      '?text=' +
      encodeURIComponent(isiPesan);

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setPesan('');

    if (Number(dp || 0) > Number(total || 0)) {
      setPesan('Gagal: Nominal DP tidak boleh melebihi total sewa.');
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('penyewaan')
      .update({
        nama_penyewa: nama,
        no_hp: hp,
        nama_barang: barang,
        tanggal_booking: tglBooking,
        tanggal_sewa: tglSewa,
        jatuh_tempo: jatuhTempo,
        tanggal_pengembalian: tglKembali || null,
        total_sewa: Number(total || 0),
        nominal_dp: Number(dp || 0),
        tanggal_dp_diterima: tglDp || null,
        status_pembayaran: statusBayar,
        status_barang: statusBarang,
        status_pengembalian: statusKembali,
        keterangan: keterangan || null,
      })
      .eq('id', awal.id);

    if (error) {
      setLoading(false);
      setPesan('Gagal menyimpan: ' + error.message);
      return;
    }

    const { data: d } = await supabase.rpc('denda_penyewaan', {
      p_id: awal.id,
    });

    if (typeof d === 'number') {
      setDenda(d);
    }

    setLoading(false);
    setPesan('Data penyewaan berhasil disimpan.');
    router.refresh();
  }

  async function hapus() {
    const yakin = window.confirm(
      'Apakah kamu yakin ingin menghapus data penyewaan ini?'
    );

    if (!yakin) return;

    setLoading(true);

    const { error } = await supabase
      .from('penyewaan')
      .delete()
      .eq('id', awal.id);

    setLoading(false);

    if (error) {
      setPesan('Gagal menghapus: ' + error.message);
      return;
    }

    router.push('/admin/penyewaan');
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={simpan} className="card space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Informasi Penyewaan
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ubah informasi pelanggan dan detail transaksi penyewaan.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Nama Pelanggan</label>
            <input
              className="input"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">Nomor WhatsApp</label>
            <input
              type="tel"
              className="input"
              placeholder="08xxxxxxxxxx"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Nama Barang / Kostum</label>
          <input
            className="input"
            value={barang}
            onChange={(e) => setBarang(e.target.value)}
            required
          />
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 font-semibold text-slate-900">
            Jadwal Penyewaan
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label">Tanggal Booking</label>
              <input
                type="date"
                className="input"
                value={tglBooking}
                onChange={(e) => setTglBooking(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Tanggal Sewa</label>
              <input
                type="date"
                className="input"
                value={tglSewa}
                onChange={(e) => setTglSewa(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Jatuh Tempo</label>
              <input
                type="date"
                className="input"
                value={jatuhTempo}
                min={tglSewa}
                onChange={(e) => setJatuhTempo(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Tanggal Pengembalian</label>
              <input
                type="date"
                className="input"
                value={tglKembali}
                onChange={(e) => setTglKembali(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 font-semibold text-slate-900">
            Informasi Pembayaran
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Total Sewa (Rp)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Nominal DP (Rp)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={dp}
                onChange={(e) => setDp(e.target.value)}
              />
            </div>

            <div>
              <label className="label">Tanggal DP Diterima</label>
              <input
                type="date"
                className="input"
                value={tglDp}
                onChange={(e) => setTglDp(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Sisa pembayaran</p>
            <p className="text-xl font-bold text-slate-900">
              {formatRupiah(sisaPembayaran)}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 font-semibold text-slate-900">
            Status Penyewaan
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Status Pembayaran</label>
              <select
                className="input"
                value={statusBayar}
                onChange={(e) =>
                  setStatusBayar(
                    e.target.value as Penyewaan['status_pembayaran']
                  )
                }
              >
                <option value="belum_bayar">Belum bayar</option>
                <option value="dp">DP</option>
                <option value="lunas">Lunas</option>
              </select>
            </div>

            <div>
              <label className="label">Status Barang</label>
              <select
                className="input"
                value={statusBarang}
                onChange={(e) =>
                  setStatusBarang(
                    e.target.value as Penyewaan['status_barang']
                  )
                }
              >
                <option value="booking">Booking</option>
                <option value="disewa">Disewa</option>
                <option value="kembali">Kembali</option>
              </select>
            </div>

            <div>
              <label className="label">Status Pengembalian</label>
              <select
                className="input"
                value={statusKembali}
                onChange={(e) =>
                  setStatusKembali(
                    e.target.value as Penyewaan['status_pengembalian']
                  )
                }
              >
                <option value="belum_kembali">Belum kembali</option>
                <option value="sudah_kembali">Sudah kembali</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="label">Keterangan</label>
          <textarea
            className="input"
            rows={3}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Tambahkan catatan penyewaan..."
          />
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <h3 className="font-semibold text-slate-900">
            Informasi Keterlambatan
          </h3>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">
                Hari keterlambatan
              </p>
              <p className="text-lg font-bold text-slate-900">
                {awal.terlambat_hari} hari
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Estimasi denda
              </p>
              <p className="text-lg font-bold text-slate-900">
                {formatRupiah(Number(denda || 0))}
              </p>
            </div>
          </div>
        </div>

        {pesan && (
          <p
            className={
              'rounded-lg p-3 text-sm ' +
              (pesan.startsWith('Gagal')
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700')
            }
          >
            {pesan}
          </p>
        )}

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
          >
            {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={hapus}
            disabled={loading}
          >
            Hapus Penyewaan
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={() => router.push('/admin/penyewaan')}
          >
            Kembali
          </button>
        </div>
      </form>

      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Hubungi Pelanggan
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Siapkan pesan WhatsApp berdasarkan data penyewaan.
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-4">
          <p className="text-sm text-emerald-800">Nomor pelanggan</p>
          <p className="mt-1 text-lg font-bold text-emerald-950">
            {hp || 'Belum ada nomor'}
          </p>
        </div>

        <div>
          <label className="label">Pilih template pesan</label>
          <select
            className="input"
            value={template}
            onChange={(e) =>
              buatPesan(e.target.value as TemplateWhatsApp)
            }
          >
            <option value="konfirmasi">Konfirmasi penyewaan</option>
            <option value="tagihan">Informasi tagihan pembayaran</option>
            <option value="pengembalian">Pengingat pengembalian</option>
          </select>
        </div>

        <div>
          <label className="label">Isi pesan WhatsApp</label>
          <textarea
            className="input"
            rows={10}
            value={isiPesan}
            onChange={(e) => setIsiPesan(e.target.value)}
            placeholder="Pilih template untuk membuat pesan..."
          />
          <p className="mt-1 text-xs text-slate-500">
            Pesan dapat diedit sebelum membuka WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={bukaWhatsApp}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
        >
          <span>WhatsApp</span>
          <span>→</span>
          Buka Chat Pelanggan
        </button>
      </section>
    </div>
  );
}
