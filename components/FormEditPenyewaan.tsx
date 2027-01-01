'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Kostum = {
  id: string;
  kode: string;
  nama_label: string | null;
  nama_kostum?: string | null;
  ukuran: string | null;
  harga_sewa: number;
  aktif: boolean;
  status_ketersediaan?: string;
};

type DetailAwal = {
  id: string;
  kostum_id: string;
  harga_sewa: number;
  subtotal: number;
  kostum?: Kostum | null;
};

type Props = {
  transaksi: any;
  pelanggan: any;
  detailAwal: DetailAwal[];
  inventarisAwal: Kostum[];
  sudahDibayar: number;
  adaRiwayatPengembalian: boolean;
};

type Pilihan = { kostum_id: string; harga_sewa: number };

const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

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
  const [hp, setHp] = useState(pelanggan.no_hp || '');
  const [alamat, setAlamat] = useState(pelanggan.alamat || '');
  const [tanggalSewa, setTanggalSewa] = useState(transaksi.tanggal_sewa || '');
  const [jatuhTempo, setJatuhTempo] = useState(transaksi.jatuh_tempo || '');
  const [tanggalBooking, setTanggalBooking] = useState(transaksi.tanggal_booking || '');
  const [status, setStatus] = useState(transaksi.status || 'booking');
  const [diskon, setDiskon] = useState(String(transaksi.diskon ?? 0));
  const [catatan, setCatatan] = useState(transaksi.catatan || '');
  const [nominalPembayaran, setNominalPembayaran] = useState('');
  const [jenisPembayaran, setJenisPembayaran] = useState('dp');
  const [metodePembayaran, setMetodePembayaran] = useState('tunai');
  const [tanggalPembayaran, setTanggalPembayaran] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [catatanPembayaran, setCatatanPembayaran] = useState('');
  const [daftarKostum, setDaftarKostum] = useState<Kostum[]>(() => {
    const gabung = new Map<string, Kostum>();
    inventarisAwal.forEach((k) => gabung.set(k.id, k));
    detailAwal.forEach((d) => {
      gabung.set(d.kostum_id, {
        ...(gabung.get(d.kostum_id) || {}),
        ...(d.kostum || {}),
        id: d.kostum_id,
        kode: d.kostum?.kode || gabung.get(d.kostum_id)?.kode || '-',
        nama_label: d.kostum?.nama_label || gabung.get(d.kostum_id)?.nama_label || 'Kostum',
        ukuran: d.kostum?.ukuran || gabung.get(d.kostum_id)?.ukuran || null,
        harga_sewa: Number(d.harga_sewa),
        aktif: true,
      });
    });
    return Array.from(gabung.values()).sort((a, b) => a.kode.localeCompare(b.kode));
  });
  const [pilihan, setPilihan] = useState<Pilihan[]>(
    detailAwal.map((d) => ({
      kostum_id: d.kostum_id,
      harga_sewa: Number(d.harga_sewa),
    }))
  );
  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    let aktif = true;
    async function muatInventaris() {
      const { data, error } = await supabase
        .from('v_ketersediaan_kostum')
        .select('*')
        .eq('aktif', true)
        .order('kode');

      if (!aktif) return;
      if (error) {
        setPesan('Gagal memuat inventaris: ' + error.message);
      } else {
        const tersedia = (data || []) as Kostum[];
        setDaftarKostum((lama) => {
          const gabung = new Map<string, Kostum>();
          lama.forEach((k) => gabung.set(k.id, k));
          tersedia.forEach((k) => gabung.set(k.id, k));
          return Array.from(gabung.values()).sort((a, b) => a.kode.localeCompare(b.kode));
        });
      }
      setMemuat(false);
    }
    muatInventaris();
    return () => { aktif = false; };
  }, []);

  const subtotal = useMemo(
    () => pilihan.reduce((sum, item) => sum + Math.max(0, Number(item.harga_sewa) || 0), 0),
    [pilihan]
  );
  const nilaiDiskon = Math.max(0, Number(diskon) || 0);
  const total = Math.max(0, subtotal - nilaiDiskon);
  const totalSudahDibayar = Number(sudahDibayar) || 0;
  const sisaTagihan = Math.max(0, total - totalSudahDibayar);
  const pembayaranBaru = Math.max(0, Number(nominalPembayaran) || 0);

  function tambahKostum(id: string) {
    const item = daftarKostum.find((k) => k.id === id);
    if (!item || pilihan.some((p) => p.kostum_id === id)) return;
    if (item.status_ketersediaan && item.status_ketersediaan !== 'tersedia') {
      setPesan('Kostum sedang tidak tersedia.');
      return;
    }
    setPilihan((lama) => [...lama, { kostum_id: id, harga_sewa: Number(item.harga_sewa) || 0 }]);
    setPesan('');
  }

  function ubahHarga(id: string, harga: number) {
    setPilihan((lama) => lama.map((item) =>
      item.kostum_id === id ? { ...item, harga_sewa: Math.max(0, harga) } : item
    ));
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPesan('');

    if (!nama.trim() || !hp.trim()) return setPesan('Nama pelanggan dan nomor HP wajib diisi.');
    if (!tanggalBooking || !tanggalSewa || !jatuhTempo) return setPesan('Lengkapi semua tanggal.');
    if (jatuhTempo < tanggalSewa) return setPesan('Jatuh tempo tidak boleh sebelum tanggal sewa.');
    if (!pilihan.length) return setPesan('Pilih minimal satu kostum.');
    if (nilaiDiskon > subtotal) return setPesan('Diskon tidak boleh lebih besar dari subtotal.');
    if (total < totalSudahDibayar) {
      return setPesan('Total penyewaan tidak boleh lebih kecil dari jumlah yang sudah dibayar.');
    }
    if (pembayaranBaru > sisaTagihan) {
      return setPesan('Pembayaran baru melebihi sisa tagihan.');
    }
    if (pembayaranBaru > 0 && !tanggalPembayaran) {
      return setPesan('Tanggal pembayaran wajib diisi.');
    }

    setLoading(true);
    try {
      const { error: pelangganError } = await supabase
        .from('pelanggan')
        .update({ nama: nama.trim(), no_hp: hp.trim(), alamat: alamat.trim() || null })
        .eq('id', pelanggan.id);
      if (pelangganError) throw pelangganError;

      const { error: transaksiError } = await supabase
        .from('transaksi_penyewaan')
        .update({
          tanggal_booking: tanggalBooking,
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

      const { error: hapusDetailError } = await supabase
        .from('detail_penyewaan')
        .delete()
        .eq('transaksi_id', transaksi.id);
      if (hapusDetailError) throw hapusDetailError;

      const rows = pilihan.map((item) => ({
        transaksi_id: transaksi.id,
        kostum_id: item.kostum_id,
        harga_sewa: Number(item.harga_sewa) || 0,
        subtotal: Number(item.harga_sewa) || 0,
      }));
      const { error: insertError } = await supabase.from('detail_penyewaan').insert(rows);
      if (insertError) throw insertError;

      if (pembayaranBaru > 0) {
        const { data: authData } = await supabase.auth.getUser();

        const { error: pembayaranError } = await supabase
          .from('pembayaran')
          .insert({
            transaksi_id: transaksi.id,
            tanggal_bayar: new Date(`${tanggalPembayaran}T12:00:00`).toISOString(),
            nominal: pembayaranBaru,
            jenis: jenisPembayaran,
            metode: metodePembayaran,
            catatan: catatanPembayaran.trim() || null,
            dibuat_oleh: authData.user?.id || null,
          });

        if (pembayaranError) throw pembayaranError;
      }

      router.push(`/admin/penyewaan/${transaksi.id}`);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setPesan('Gagal menyimpan perubahan: ' + message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={simpan} className="card space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Data pelanggan</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Nama pelanggan</label>
            <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} required />
          </div>
          <div>
            <label className="label">Nomor HP / WhatsApp</label>
            <input className="input" value={hp} onChange={(e) => setHp(e.target.value)} required />
          </div>
        </div>
        <div>
          <label className="label">Alamat</label>
          <textarea className="input" rows={2} value={alamat} onChange={(e) => setAlamat(e.target.value)} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Tanggal dan status</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Tanggal booking</label><input className="input" type="date" value={tanggalBooking} onChange={(e) => setTanggalBooking(e.target.value)} required /></div>
          <div><label className="label">Tanggal sewa</label><input className="input" type="date" value={tanggalSewa} onChange={(e) => setTanggalSewa(e.target.value)} required /></div>
          <div><label className="label">Jatuh tempo</label><input className="input" type="date" value={jatuhTempo} onChange={(e) => setJatuhTempo(e.target.value)} required /></div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="draft">Draft</option><option value="booking">Booking</option>
              <option value="dikonfirmasi">Dikonfirmasi</option><option value="disewa">Disewa</option>
              <option value="selesai">Selesai</option><option value="dibatalkan">Dibatalkan</option>
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Kostum yang disewa</h2>
        <select className="input" value="" disabled={memuat} onChange={(e) => tambahKostum(e.target.value)}>
          <option value="">{memuat ? 'Memuat inventaris...' : 'Tambah kostum'}</option>
          {daftarKostum.map((item) => (
            <option key={item.id} value={item.id}
              disabled={pilihan.some((p) => p.kostum_id === item.id) ||
                (!!item.status_ketersediaan && item.status_ketersediaan !== 'tersedia' &&
                !detailAwal.some((d) => d.kostum_id === item.id))}>
              {item.kode} — {item.nama_kostum || item.nama_label || 'Kostum'}
              {item.ukuran ? ` (${item.ukuran})` : ''}
              {item.status_ketersediaan ? ` — ${item.status_ketersediaan}` : ''}
            </option>
          ))}
        </select>

        {pilihan.map((item) => {
          const kostum = daftarKostum.find((k) => k.id === item.kostum_id);
          return (
            <div key={item.kostum_id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{kostum?.nama_kostum || kostum?.nama_label || kostum?.kode || 'Kostum'}</p>
                <p className="text-xs text-slate-500">{kostum?.kode || '-'}</p>
              </div>
              <input className="input w-36" type="number" min="0" value={item.harga_sewa}
                onChange={(e) => ubahHarga(item.kostum_id, Number(e.target.value))} />
              <button type="button" onClick={() => setPilihan((lama) => lama.filter((p) => p.kostum_id !== item.kostum_id))}
                className="text-sm font-semibold text-red-600">Hapus</button>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Total penyewaan</h2>
        <div><label className="label">Diskon (Rp)</label><input className="input" type="number" min="0" value={diskon} onChange={(e) => setDiskon(e.target.value)} /></div>
        <div className="rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><b>{rp(subtotal)}</b></div>
          <div className="mt-2 flex justify-between"><span>Diskon</span><b>{rp(nilaiDiskon)}</b></div>
          <div className="mt-3 flex justify-between border-t pt-3 text-base"><span className="font-bold">Total</span><b>{rp(total)}</b></div>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 space-y-4">
          <h3 className="font-bold">Pembayaran</h3>

          <div className="grid gap-2 sm:grid-cols-2 text-sm">
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">Sudah dibayar</span>
              <p className="font-bold">{rp(totalSudahDibayar)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">Sisa tagihan</span>
              <p className="font-bold">{rp(sisaTagihan)}</p>
            </div>
          </div>

          <div>
            <label className="label">Nominal pembayaran baru (Rp)</label>
            <input
              className="input"
              type="number"
              min="0"
              max={sisaTagihan}
              value={nominalPembayaran}
              onChange={(e) => setNominalPembayaran(e.target.value)}
              placeholder="Masukkan uang yang diterima"
            />
          </div>

          {pembayaranBaru > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Tanggal pembayaran</label>
                  <input
                    className="input"
                    type="date"
                    value={tanggalPembayaran}
                    onChange={(e) => setTanggalPembayaran(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Jenis pembayaran</label>
                  <select className="input" value={jenisPembayaran} onChange={(e) => setJenisPembayaran(e.target.value)}>
                    <option value="dp">DP</option>
                    <option value="pelunasan">Pelunasan</option>
                    <option value="lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="label">Metode pembayaran</label>
                  <select className="input" value={metodePembayaran} onChange={(e) => setMetodePembayaran(e.target.value)}>
                    <option value="tunai">Tunai</option>
                    <option value="transfer">Transfer</option>
                    <option value="qris">QRIS</option>
                    <option value="lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="label">Catatan pembayaran</label>
                  <input
                    className="input"
                    value={catatanPembayaran}
                    onChange={(e) => setCatatanPembayaran(e.target.value)}
                    placeholder="Opsional"
                  />
                </div>
              </div>
              <div className="rounded-lg bg-blue-50 p-3 text-sm">
                Sisa setelah pembayaran baru:
                <b className="ml-2">{rp(Math.max(0, sisaTagihan - pembayaranBaru))}</b>
              </div>
            </>
          )}
        </div>

        <div><label className="label">Catatan penyewaan</label><textarea className="input" rows={3} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></div>
      </section>

      {pesan && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{pesan}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Menyimpan...' : 'Simpan perubahan'}</button>
        <button className="rounded-xl border px-4 py-2 text-sm font-semibold" type="button"
          onClick={() => router.push(`/admin/penyewaan/${transaksi.id}`)}>Batal</button>
      </div>
      <p className="text-xs text-slate-500">Pembayaran baru akan ditambahkan ke riwayat pembayaran. Riwayat sebelumnya tetap tersimpan.</p>
    </form>
  );
}
