'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { hariIni, tambahHari } from '@/lib/format';

export default function FormBooking({ namaAwal = '', hpAwal = '' }: { namaAwal?: string; hpAwal?: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [nama, setNama] = useState(namaAwal);
  const [hp, setHp] = useState(hpAwal);
  const [barang, setBarang] = useState('');
  const [tglSewa, setTglSewa] = useState(hariIni());
  const [jatuhTempo, setJatuhTempo] = useState(tambahHari(hariIni(), 1));
  const [keterangan, setKeterangan] = useState('');
  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setPesan('');
    setLoading(true);

    const { data, error } = await supabase.rpc('create_booking', {
      p_nama_penyewa: nama,
      p_no_hp: hp,
      p_nama_barang: barang,
      p_tanggal_sewa: tglSewa,
      p_jatuh_tempo: jatuhTempo,
      p_keterangan: keterangan,
    });

    setLoading(false);

    if (error) {
      setPesan('Gagal: ' + error.message);
      return;
    }

    router.push('/booking-saya?baru=' + data);
    router.refresh();
  }

  return (
    <form onSubmit={simpan} className="card space-y-4">
      <div>
        <label className="label">Nama Penyewa</label>
        <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} required />
      </div>
      <div>
        <label className="label">No / HP</label>
        <input className="input" value={hp} onChange={(e) => setHp(e.target.value)} required />
      </div>
      <div>
        <label className="label">Nama Barang</label>
        <input
          className="input"
          placeholder="Contoh: Baju Dayak, Topeng Barong"
          value={barang}
          onChange={(e) => setBarang(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Tanggal Sewa</label>
          <input type="date" className="input" value={tglSewa} onChange={(e) => setTglSewa(e.target.value)} required />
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
      </div>
      <div>
        <label className="label">Keterangan (opsional)</label>
        <textarea className="input" rows={3} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
      </div>

      {pesan && <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{pesan}</p>}

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? 'Menyimpan...' : 'Kirim Booking'}
      </button>
      <p className="text-xs text-slate-500">
        Booking akan berstatus "Booking" dan "Belum bayar". Admin akan menghubungi Anda untuk pembayaran.
      </p>
    </form>
  );
}
