
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { hariIni, tambahHari } from '@/lib/format';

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

type Pilihan = {
  kostum_id: string;
  harga_sewa: number;
};

export default function FormTambah() {
  const router = useRouter();
  const supabase = createClient();

  const [nama, setNama] = useState('');
  const [hp, setHp] = useState('');
  const [alamat, setAlamat] = useState('');
  const [daftarKostum, setDaftarKostum] = useState<Kostum[]>([]);
  const [pilihan, setPilihan] = useState<Pilihan[]>([]);
  const [tanggalSewa, setTanggalSewa] = useState(hariIni());
  const [jatuhTempo, setJatuhTempo] = useState(tambahHari(hariIni(), 1));
  const [diskon, setDiskon] = useState('0');
  const [dp, setDp] = useState('');
  const [metode, setMetode] = useState('tunai');
  const [status, setStatus] = useState('booking');
  const [catatan, setCatatan] = useState('');
  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    async function muatInventaris() {
      const { data, error } = await supabase
        .from('v_ketersediaan_kostum')
        .select('*')
        .eq('aktif', true)
        .order('kode');

      if (error) {
        setPesan('Gagal memuat kostum: ' + error.message);
      } else {
        setDaftarKostum((data || []) as Kostum[]);
      }

      setMemuat(false);
    }

    muatInventaris();
  }, []);

  const subtotal = useMemo(
    () => pilihan.reduce((total, item) => total + Number(item.harga_sewa), 0),
    [pilihan]
  );

  const nilaiDiskon = Math.max(0, Number(diskon) || 0);
  const total = Math.max(0, subtotal - nilaiDiskon);
  const nilaiDP = Math.max(0, Number(dp) || 0);

  const rupiah = (angka: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(angka);

  function tambahKostum(id: string) {
    const item = daftarKostum.find((k) => k.id === id);

    if (!item || pilihan.some((p) => p.kostum_id === id)) return;

    if (item.status_ketersediaan !== 'tersedia') {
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
    setPilihan((lama) => lama.filter((item) => item.kostum_id !== id));
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPesan('');

    if (!nama.trim() || !hp.trim()) {
      setPesan('Nama pelanggan dan nomor HP wajib diisi.');
      return;
    }

    if (pilihan.length === 0) {
      setPesan('Pilih minimal satu kostum.');
      return;
    }

    if (jatuhTempo < tanggalSewa) {
      setPesan('Jatuh tempo tidak boleh sebelum tanggal sewa.');
      return;
    }

    if (nilaiDiskon > subtotal) {
      setPesan('Diskon tidak boleh lebih besar dari subtotal.');
      return;
    }

    if (nilaiDP > total) {
      setPesan('DP tidak boleh melebihi total penyewaan.');
      return;
    }

    setLoading(true);

    let transaksiId: string | null = null;

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      // 1. Cari pelanggan berdasarkan nomor HP.
      const { data: pelangganLama, error: cariError } = await supabase
        .from('pelanggan')
        .select('id')
        .eq('no_hp', hp.trim())
        .maybeSingle();

      if (cariError) throw cariError;

      let pelangganId = pelangganLama?.id;

      // 2. Buat pelanggan jika belum ada.
      if (pelangganId) {
        const { error } = await supabase
          .from('pelanggan')
          .update({
            nama: nama.trim(),
            alamat: alamat.trim() || null,
          })
          .eq('id', pelangganId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('pelanggan')
          .insert({
            nama: nama.trim(),
            no_hp: hp.trim(),
            alamat: alamat.trim() || null,
          })
          .select('id')
          .single();

        if (error) throw error;
        pelangganId = data.id;
      }

      // 3. Buat transaksi utama.
      const sekarang = new Date();
      const kodeTanggal = [
        sekarang.getFullYear(),
        String(sekarang.getMonth() + 1).padStart(2, '0'),
        String(sekarang.getDate()).padStart(2, '0'),
      ].join('');

      const nomorTransaksi =
        `GM-${kodeTanggal}-${sekarang.getTime()}`;

      const { data: transaksi, error: transaksiError } = await supabase
        .from('transaksi_penyewaan')
        .insert({
          nomor_transaksi: nomorTransaksi,
          pelanggan_id: pelangganId,
          tanggal_booking: hariIni(),
          tanggal_sewa: tanggalSewa,
          jatuh_tempo: jatuhTempo,
          status,
          subtotal,
          diskon: nilaiDiskon,
          total,
          catatan: catatan.trim() || null,
          dibuat_oleh: auth.user?.id || null,
        })
        .select('id')
        .single();

      if (transaksiError) throw transaksiError;

      transaksiId = transaksi.id;

      // 4. Simpan semua kostum dalam detail transaksi.
      const detail = pilihan.map((item) => ({
        transaksi_id: transaksi.id,
        kostum_id: item.kostum_id,
        harga_sewa: item.harga_sewa,
        subtotal: item.harga_sewa,
      }));

      const { error: detailError } = await supabase
        .from('detail_penyewaan')
        .insert(detail);

      if (detailError) throw detailError;

      // 5. Simpan pembayaran DP jika ada.
      if (nilaiDP > 0) {
        const { error: bayarError } = await supabase
          .from('pembayaran')
          .insert({
            transaksi_id: transaksi.id,
            tanggal_bayar: new Date().toISOString(),
            nominal: nilaiDP,
            jenis: 'dp',
            metode,
            catatan: 'Pembayaran DP penyewaan',
            dibuat_oleh: auth.user?.id || null,
          });

        if (bayarError) throw bayarError;
      }

      router.push('/admin/penyewaan');
      router.refresh();
      return;

    } catch (error: unknown) {
      console.error('DETAIL ERROR PENYEWAAN:', error);

      if (transaksiId) {
        const { error: hapusError } = await supabase
          .from('transaksi_penyewaan')
          .delete()
          .eq('id', transaksiId);

        if (hapusError) {
          console.error('GAGAL MEMBERSIHKAN TRANSAKSI:', hapusError);
        }
      }

      if (typeof error === 'object' && error !== null) {
        const detail = error as {
          message?: string;
          details?: string;
          hint?: string;
          code?: string;
        };

        setPesan(
          [
            'Gagal menyimpan penyewaan:',
            detail.message || 'Pesan error tidak tersedia',
            detail.details || '',
            detail.hint ? 'Petunjuk: ' + detail.hint : '',
            detail.code ? 'Kode: ' + detail.code : '',
          ].filter(Boolean).join(' | ')
        );
      } else {
        setPesan('Gagal menyimpan penyewaan: ' + String(error));
      }

      setLoading(false);
    }
  }

  return (
    <form onSubmit={simpan} className="card space-y-7">
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Data Pelanggan</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Nama pelanggan</label>
            <input
              className="input"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama lengkap"
              required
            />
          </div>

          <div>
            <label className="label">Nomor HP / WhatsApp</label>
            <input
              className="input"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              placeholder="08xxxxxxxxxx"
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Alamat</label>
          <textarea
            className="input"
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            placeholder="Alamat pelanggan"
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Kostum yang Disewa</h2>

        <select
          className="input"
          value=""
          disabled={memuat}
          onChange={(e) => tambahKostum(e.target.value)}
        >
          <option value="">
            {memuat ? 'Memuat inventaris...' : 'Pilih kostum'}
          </option>

          {daftarKostum.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={
                item.status_ketersediaan !== 'tersedia' ||
                pilihan.some((p) => p.kostum_id === item.id)
              }
            >
              {item.kode} — {item.nama_kostum}
              {item.ukuran ? ` (${item.ukuran})` : ''}
              {' — '}
              {item.status_ketersediaan}
            </option>
          ))}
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
                  {barang?.nama_kostum || barang?.nama_label || barang?.kode}
                </p>
                <p className="text-xs text-slate-500">{barang?.kode}</p>
              </div>

              <input
                className="input w-36"
                type="number"
                min="0"
                value={item.harga_sewa}
                onChange={(e) =>
                  ubahHarga(item.kostum_id, Number(e.target.value))
                }
              />

              <button
                type="button"
                onClick={() => hapusKostum(item.kostum_id)}
                className="text-sm font-medium text-red-600"
              >
                Hapus
              </button>
            </div>
          );
        })}

        {!memuat && daftarKostum.length === 0 && (
          <p className="text-sm text-amber-700">
            Tidak ada kostum aktif yang ditemukan di inventaris.
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Jadwal Penyewaan</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Tanggal sewa</label>
            <input
              className="input"
              type="date"
              value={tanggalSewa}
              onChange={(e) => setTanggalSewa(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">Jatuh tempo</label>
            <input
              className="input"
              type="date"
              min={tanggalSewa}
              value={jatuhTempo}
              onChange={(e) => setJatuhTempo(e.target.value)}
              required
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Pembayaran</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Diskon (Rp)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={diskon}
              onChange={(e) => setDiskon(e.target.value)}
            />
          </div>

          <div>
            <label className="label">DP (Rp)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={dp}
              onChange={(e) => setDp(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Metode pembayaran</label>
            <select
              className="input"
              value={metode}
              onChange={(e) => setMetode(e.target.value)}
            >
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
              <option value="qris">QRIS</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label className="label">Status transaksi</label>
            <select
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="booking">Booking</option>
              <option value="dikonfirmasi">Dikonfirmasi</option>
              <option value="disewa">Disewa</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-5 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{rupiah(subtotal)}</span>
          </div>
          <div className="mt-2 flex justify-between">
            <span>Diskon</span>
            <span>{rupiah(nilaiDiskon)}</span>
          </div>
          <div className="mt-3 flex justify-between border-t pt-3 font-bold">
            <span>Total</span>
            <span className="text-lg">{rupiah(total)}</span>
          </div>
          <div className="mt-2 flex justify-between">
            <span>DP</span>
            <span>{rupiah(nilaiDP)}</span>
          </div>
          <div className="mt-2 flex justify-between font-semibold">
            <span>Sisa pembayaran</span>
            <span>{rupiah(total - nilaiDP)}</span>
          </div>
        </div>
      </section>

      <section>
        <label className="label">Catatan</label>
        <textarea
          className="input"
          rows={3}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Catatan tambahan..."
        />
      </section>

      {pesan && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {pesan}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={loading || memuat}
          className="btn-primary"
        >
          {loading ? 'Menyimpan...' : 'Simpan Penyewaan'}
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => router.back()}
          disabled={loading}
        >
          Batal
        </button>
      </div>
    </form>
  );
}
