
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Kategori = {
  id: string;
  nama: string;
};

type Jenis = {
  id: string;
  kategori_id: string;
  nama: string;
};

type Kostum = {
  id: string;
  kode: string;
  jenis_kostum_id: string;
  nama_label: string | null;
  ukuran: string | null;
  warna: string | null;
  kondisi: string;
  harga_sewa: number;
  catatan: string | null;
  aktif: boolean;
};

export default function EditKostumPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const id = params.id as string;

  const [kostum, setKostum] = useState<Kostum | null>(null);
  const [jumlahBarang, setJumlahBarang] = useState({
    total: 0,
    tersedia: 0,
    disewa: 0,
  });

  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [jenis, setJenis] = useState<Jenis[]>([]);

  const [kategoriId, setKategoriId] = useState('');
  const [jenisId, setJenisId] = useState('');
  const [namaLabel, setNamaLabel] = useState('');
  const [ukuran, setUkuran] = useState('');
  const [warna, setWarna] = useState('');
  const [kondisi, setKondisi] = useState('baik');
  const [harga, setHarga] = useState('');
  const [catatan, setCatatan] = useState('');
  const [aktif, setAktif] = useState(true);

  const [loading, setLoading] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState('');
  const [berhasil, setBerhasil] = useState(false);

  useEffect(() => {
    async function loadData() {
      const [kostumRes, kategoriRes, jenisRes] = await Promise.all([
        supabase.from('kostum').select('*').eq('id', id).single(),
        supabase.from('kategori_kostum').select('id,nama').order('nama'),
        supabase.from('jenis_kostum').select('id,kategori_id,nama').order('nama'),
      ]);

      if (kostumRes.error) {
        setPesan('Gagal mengambil kostum: ' + kostumRes.error.message);
        setLoading(false);
        return;
      }

      if (kategoriRes.error || jenisRes.error) {
        setPesan(
          'Gagal mengambil kategori atau jenis: ' +
          (kategoriRes.error?.message || jenisRes.error?.message)
        );
        setLoading(false);
        return;
      }

      const data = kostumRes.data as Kostum;
      const { data: unitJenis, error: unitError } = await supabase
        .from('kostum')
        .select('id,aktif,kondisi')
        .eq('jenis_kostum_id', data.jenis_kostum_id);

      if (unitError) {
        setPesan('Gagal menghitung jumlah barang: ' + unitError.message);
        setLoading(false);
        return;
      }

      const unit = unitJenis || [];
      const ids = unit.map((item) => item.id);

      let idsDisewa = new Set<string>();

      if (ids.length > 0) {
        const { data: detailDisewa, error: sewaError } = await supabase
          .from('detail_penyewaan')
          .select('kostum_id, transaksi_penyewaan!inner(status)')
          .in('kostum_id', ids)
          .eq('transaksi_penyewaan.status', 'disewa');

        if (sewaError) {
          setPesan('Gagal menghitung barang yang disewa: ' + sewaError.message);
          setLoading(false);
          return;
        }

        idsDisewa = new Set((detailDisewa || []).map((item) => item.kostum_id));
      }

      setJumlahBarang({
        total: unit.length,
        tersedia: unit.filter(
          (item) =>
            item.aktif &&
            String(item.kondisi || '').toLowerCase() === 'baik' &&
            !idsDisewa.has(item.id)
        ).length,
        disewa: idsDisewa.size,
      });

      const daftarJenis = jenisRes.data || [];
      const jenisTerpilih = daftarJenis.find(
        (item) => item.id === data.jenis_kostum_id
      );

      setKostum(data);
      setKategori(kategoriRes.data || []);
      setJenis(daftarJenis);

      setKategoriId(jenisTerpilih?.kategori_id || '');
      setJenisId(data.jenis_kostum_id);
      setNamaLabel(data.nama_label || '');
      setUkuran(data.ukuran || '');
      setWarna(data.warna || '');
      setKondisi(data.kondisi);
      setHarga(String(data.harga_sewa ?? 0));
      setCatatan(data.catatan || '');
      setAktif(data.aktif);

      setLoading(false);
    }

    loadData();
  }, [id]);

  const jenisTersedia = jenis.filter(
    (item) => String(item.kategori_id) === String(kategoriId)
  );

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setMenyimpan(true);
    setPesan('');
    setBerhasil(false);

    const jenisValid = jenisTersedia.some((item) => item.id === jenisId);

    if (!jenisValid) {
      setPesan('Silakan pilih jenis kostum yang sesuai dengan kategori.');
      setMenyimpan(false);
      return;
    }

    const { error } = await supabase
      .from('kostum')
      .update({
        jenis_kostum_id: jenisId,
        nama_label: namaLabel.trim() || null,
        ukuran: ukuran || null,
        warna: warna.trim() || null,
        kondisi,
        harga_sewa: Number(harga),
        catatan: catatan.trim() || null,
        aktif,
      })
      .eq('id', id);

    if (error) {
      console.error('ERROR EDIT KOSTUM:', error);
      setPesan(
        [
          error.message,
          error.details,
          error.hint,
          error.code ? `Kode: ${error.code}` : '',
        ].filter(Boolean).join(' | ')
      );
      setMenyimpan(false);
      return;
    }

    setBerhasil(true);
    setPesan('Data kostum berhasil diperbarui.');

    setTimeout(() => {
      router.push('/admin/inventaris');
      router.refresh();
    }, 1000);

    setMenyimpan(false);
  }

  const fieldClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-800';

  if (loading) {
    return <main className="p-8 text-sm text-slate-500">Memuat data kostum...</main>;
  }

  if (!kostum) {
    return (
      <main className="p-8">
        <p className="text-sm text-red-600">{pesan || 'Kostum tidak ditemukan.'}</p>
        <button
          onClick={() => router.push('/admin/inventaris')}
          className="mt-4 text-sm font-semibold text-slate-700"
        >
          ← Kembali ke inventaris
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <button
        onClick={() => router.push('/admin/inventaris')}
        className="text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        ← Kembali ke inventaris
      </button>

      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Inventaris / Edit
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Edit Kostum
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Ubah informasi kostum tanpa mengganti kode inventaris.
        </p>
      </div>

      <form
        onSubmit={simpan}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-400">KODE INVENTARIS</p>
          <p className="mt-1 text-2xl font-bold tracking-wider text-slate-900">
            {kostum.kode}
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-bold text-slate-900">Jumlah Barang untuk Jenis Ini</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Total Barang</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{jumlahBarang.total}</p>
            </div>
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-xs text-green-700">Tersedia</p>
              <p className="mt-2 text-2xl font-bold text-green-800">{jumlahBarang.tersedia}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs text-amber-700">Sedang Disewa</p>
              <p className="mt-2 text-2xl font-bold text-amber-800">{jumlahBarang.disewa}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Jumlah dihitung otomatis dari seluruh unit dengan jenis kostum yang sama.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-bold text-slate-900">Kategori dan Jenis</h2>

          <div>
            <label className="mb-2 block text-sm font-medium">Kategori</label>
            <select
              className={fieldClass}
              value={kategoriId}
              onChange={(e) => {
                setKategoriId(e.target.value);
                setJenisId('');
              }}
              required
            >
              <option value="">Pilih kategori</option>
              {kategori.map((item) => (
                <option key={item.id} value={item.id}>{item.nama}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Jenis Kostum</label>
            <select
              className={fieldClass}
              value={jenisId}
              onChange={(e) => setJenisId(e.target.value)}
              required
            >
              <option value="">Pilih jenis kostum</option>
              {jenisTersedia.map((item) => (
                <option key={item.id} value={item.id}>{item.nama}</option>
              ))}
            </select>
          </div>
        </section>

        <div className="border-t border-slate-100" />

        <section className="space-y-4">
          <h2 className="font-bold text-slate-900">Informasi Kostum</h2>

          <div>
            <label className="mb-2 block text-sm font-medium">Nama / Label</label>
            <input
              className={fieldClass}
              value={namaLabel}
              onChange={(e) => setNamaLabel(e.target.value)}
              placeholder="Nama kostum"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Ukuran</label>
              <select
                className={fieldClass}
                value={ukuran}
                onChange={(e) => setUkuran(e.target.value)}
              >
                <option value="">Pilih ukuran</option>
                {['Anak', 'S', 'M', 'L', 'XL', 'XXL', 'All Size'].map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Warna</label>
              <input
                className={fieldClass}
                value={warna}
                onChange={(e) => setWarna(e.target.value)}
                placeholder="Warna kostum"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Kondisi</label>
              <select
                className={fieldClass}
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value)}
              >
                <option value="baik">Baik</option>
                <option value="perlu_perbaikan">Perlu Perbaikan</option>
                <option value="rusak">Rusak</option>
                <option value="hilang">Hilang</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Harga Sewa (Rp)</label>
              <input
                type="number"
                min="0"
                required
                className={fieldClass}
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Catatan</label>
            <textarea
              rows={3}
              className={fieldClass}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan tambahan..."
            />
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <input
              type="checkbox"
              checked={aktif}
              onChange={(e) => setAktif(e.target.checked)}
              className="h-4 w-4"
            />
            <span>
              <span className="block font-semibold text-slate-800">Kostum aktif</span>
              <span className="text-xs text-slate-500">
                Nonaktifkan jika kostum tidak lagi disewakan.
              </span>
            </span>
          </label>
        </section>

        {pesan && (
          <div className={`rounded-xl p-4 text-sm ${
            berhasil ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {pesan}
          </div>
        )}

        <button
          type="submit"
          disabled={menyimpan}
          className="w-full rounded-xl bg-slate-900 px-5 py-4 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {menyimpan ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </main>
  );
}
