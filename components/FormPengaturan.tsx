'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function FormPengaturan({
  namaAwal,
  tarifAwal,
}: {
  namaAwal: string;
  tarifAwal: number;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [nama, setNama] = useState(namaAwal);
  const [tarif, setTarif] = useState(String(tarifAwal));
  const [pesan, setPesan] = useState('');
  const [berhasil, setBerhasil] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatRupiah = (angka: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(angka || 0);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setPesan('');
    setBerhasil(false);

    const nominal = Number(tarif);

    if (!Number.isFinite(nominal) || nominal < 0) {
      setPesan('Nominal denda tidak valid.');
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from('pengaturan')
      .update({
        nama_sanggar: nama.trim(),
        tarif_denda: nominal,
      })
      .eq('id', 1);

    setLoading(false);

    if (error) {
      setPesan('Gagal menyimpan: ' + error.message);
      return;
    }

    setBerhasil(true);
    setPesan('Pengaturan berhasil disimpan.');
    router.refresh();
  }

  return (
    <form onSubmit={simpan} className="card max-w-xl space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Identitas Sanggar
        </h2>
        <label className="label mt-4">Nama Sanggar</label>
        <input
          className="input"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          required
        />
      </div>

      <div className="border-t border-slate-100 pt-5">
        <h2 className="text-lg font-bold text-slate-900">
          Denda Keterlambatan
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Tarif denda berlaku untuk setiap kostum yang terlambat dikembalikan,
          dihitung per hari.
        </p>

        <label className="label mt-4">
          Tarif Denda per Kostum per Hari (Rupiah)
        </label>

        <input
          type="number"
          min="0"
          step="1000"
          className="input text-lg font-semibold"
          value={tarif}
          onChange={(e) => setTarif(e.target.value)}
          required
        />

        <div className="mt-3 rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Tarif saat ini</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatRupiah(Number(tarif) || 0)}
          </p>
          <p className="text-xs text-slate-500">
            per kostum / per hari
          </p>
        </div>

        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Contoh: 2 kostum terlambat selama 3 hari dengan tarif Rp10.000
          menghasilkan denda Rp60.000.
        </div>
      </div>

      {pesan && (
        <p
          className={`rounded-lg p-3 text-sm ${
            berhasil
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-red-50 text-red-700'
          }`}
        >
          {pesan}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="btn-primary disabled:opacity-50"
      >
        {loading ? 'Menyimpan...' : 'Simpan Pengaturan'}
      </button>
    </form>
  );
}
