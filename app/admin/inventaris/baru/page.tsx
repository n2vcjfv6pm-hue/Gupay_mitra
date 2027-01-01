
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Kategori = {
  id: string;
  nama: string;
};

type Jenis = {
  id: string;
  kategori_id: string;
  nama: string;
  harga_sewa_default: number;
};

export default function TambahKostumPage() {
  const router = useRouter();
  const supabase = createClient();

  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [jenis, setJenis] = useState<Jenis[]>([]);

  const [kategoriId, setKategoriId] = useState('');
  const [jenisId, setJenisId] = useState('');
  const [kategoriBaru, setKategoriBaru] = useState('');
  const [jenisBaru, setJenisBaru] = useState('');

  const [namaLabel, setNamaLabel] = useState('');
  const [ukuran, setUkuran] = useState('');
  const [warna, setWarna] = useState('');
  const [kondisi, setKondisi] = useState('baik');
  const [harga, setHarga] = useState('');
  const [jumlahStok, setJumlahStok] = useState('1');
  const [catatan, setCatatan] = useState('');

  const [buatKategori, setBuatKategori] = useState(false);
  const [buatJenis, setBuatJenis] = useState(false);
  const [kode, setKode] = useState('');
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [berhasil, setBerhasil] = useState(false);

  async function loadData() {
    const [kategoriRes, jenisRes, kostumRes] = await Promise.all([
      supabase.from('kategori_kostum').select('*').order('nama'),
      supabase.from('jenis_kostum').select('*').order('nama'),
      supabase.from('kostum').select('kode'),
    ]);

    if (kategoriRes.error) {
      setPesan('Gagal membaca kategori: ' + kategoriRes.error.message);
      return;
    }

    if (jenisRes.error) {
      setPesan('Gagal membaca jenis kostum: ' + jenisRes.error.message);
      return;
    }

    if (kostumRes.error) {
      setPesan('Gagal membaca data kostum: ' + kostumRes.error.message);
      return;
    }

    setKategori(kategoriRes.data || []);
    setJenis(jenisRes.data || []);

    const angkaTerbesar = (kostumRes.data || []).reduce((max, item) => {
      const angka = Number(item.kode?.match(/^KST-(\d+)$/)?.[1] || 0);
      return Math.max(max, angka);
    }, 0);

    setKode(`KST-${String(angkaTerbesar + 1).padStart(3, '0')}`);
    setPesan('');
  }

  useEffect(() => {
    loadData();
  }, []);

  const jenisTersedia = jenis.filter(
    (item) => String(item.kategori_id) === String(kategoriId)
  );

  async function simpanKostum(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setPesan('');
    setBerhasil(false);

    try {
      let finalKategoriId = kategoriId;
      let finalJenisId = jenisId;

      // Membuat kategori baru jika diperlukan
      if (buatKategori) {
        if (!kategoriBaru.trim()) {
          throw new Error('Nama kategori belum diisi.');
        }

        const { data, error } = await supabase
          .from('kategori_kostum')
          .insert({ nama: kategoriBaru.trim() })
          .select('id')
          .single();

        if (error) throw error;
        finalKategoriId = data.id;
      }

      // Membuat jenis baru jika diperlukan
      if (buatJenis) {
        if (!jenisBaru.trim()) {
          throw new Error('Nama jenis kostum belum diisi.');
        }

        if (!finalKategoriId) {
          throw new Error('Pilih kategori terlebih dahulu.');
        }

        const { data, error } = await supabase
          .from('jenis_kostum')
          .insert({
            kategori_id: finalKategoriId,
            nama: jenisBaru.trim(),
            harga_sewa_default: Number(harga) || 0,
          })
          .select('id')
          .single();

        if (error) throw error;
        finalJenisId = data.id;
      }

      if (!finalJenisId) {
        throw new Error('Silakan pilih jenis kostum.');
      }

      if (!harga || Number(harga) < 0) {
        throw new Error('Harga sewa harus diisi dengan benar.');
      }

      // Membuat beberapa unit kostum sesuai jumlah stok
      const jumlah = Number(jumlahStok);
      if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > 500) {
        throw new Error('Jumlah stok harus berupa angka 1 sampai 500.');
      }

      const { data: semuaKode, error: kodeError } = await supabase
        .from('kostum')
        .select('kode');

      if (kodeError) throw kodeError;

      const angkaTerbesar = (semuaKode || []).reduce((max, item) => {
        const angka = Number(item.kode?.match(/^KST-(\d+)$/)?.[1] || 0);
        return Math.max(max, angka);
      }, 0);

      const unitKostum = Array.from({ length: jumlah }, (_, i) => ({
        kode: `KST-${String(angkaTerbesar + i + 1).padStart(3, '0')}`,
        jenis_kostum_id: finalJenisId,
        nama_label: namaLabel.trim() || null,
        ukuran: ukuran || null,
        warna: warna.trim() || null,
        kondisi,
        harga_sewa: Number(harga),
        catatan: catatan.trim() || null,
        aktif: true,
      }));

      const { error } = await supabase.from('kostum').insert(unitKostum);
      if (error) throw error;

      setBerhasil(true);
      setPesan(`Berhasil menambahkan ${jumlah} unit kostum, kode ${unitKostum[0].kode} sampai ${unitKostum[jumlah - 1].kode}.`);

      setNamaLabel('');
      setUkuran('');
      setWarna('');
      setKondisi('baik');
      setHarga('');
      setJumlahStok('1');
      setCatatan('');
      setJenisId('');
      setJenisBaru('');
      setBuatJenis(false);
      setKategoriBaru('');
      setBuatKategori(false);
      setKategoriId('');

      await loadData();
    } catch (error: any) {
      console.error('ERROR SIMPAN KOSTUM:', error);

      const detail = [
        error?.message,
        error?.details,
        error?.hint,
        error?.code ? `Kode: ${error.code}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      setPesan(detail || 'Terjadi kesalahan saat menyimpan kostum.');
    } finally {
      setLoading(false);
    }
  }

  const fieldClass =
    'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#172b4d]';

  return (
    <main className="min-h-screen bg-[#f5f6f8] px-4 py-8">
      <div className="mx-auto max-w-3xl">

        <button
          type="button"
          onClick={() => router.push('/admin/inventaris')}
          className="mb-6 text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          ← Kembali ke Inventaris
        </button>

        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            Gupay Mitra / Inventaris
          </p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Tambah Kostum
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Tambahkan beberapa unit kostum sekaligus ke dalam data inventaris.
          </p>
        </div>

        <form
          onSubmit={simpanKostum}
          className="space-y-7 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <section>
            <label className="text-xs font-bold tracking-wider text-gray-400">
              KODE INVENTARIS
            </label>
            <div className="mt-2 rounded-xl bg-gray-50 p-4">
              <p className="text-2xl font-bold tracking-widest text-[#172b4d]">
                {kode || 'Memuat...'}
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-bold text-gray-900">Kategori dan Jenis Kostum</h2>

            <div>
              <label className="mb-2 block text-sm font-medium">Kategori</label>

              {buatKategori ? (
                <input
                  className={fieldClass}
                  value={kategoriBaru}
                  onChange={(e) => setKategoriBaru(e.target.value)}
                  placeholder="Nama kategori baru"
                  required
                />
              ) : (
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
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  setBuatKategori(!buatKategori);
                  setKategoriId('');
                  setJenisId('');
                }}
                className="mt-2 text-xs font-semibold text-blue-600"
              >
                {buatKategori ? 'Pilih kategori tersedia' : '+ Tambah kategori baru'}
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Jenis Kostum</label>

              {buatJenis ? (
                <input
                  className={fieldClass}
                  value={jenisBaru}
                  onChange={(e) => setJenisBaru(e.target.value)}
                  placeholder="Nama jenis kostum baru"
                  required
                />
              ) : (
                <select
                  className={fieldClass}
                  value={jenisId}
                  onChange={(e) => setJenisId(e.target.value)}
                  disabled={!kategoriId || buatKategori}
                  required
                >
                  <option value="">Pilih jenis kostum</option>
                  {jenisTersedia.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  setBuatJenis(!buatJenis);
                  setJenisId('');
                }}
                className="mt-2 text-xs font-semibold text-blue-600"
              >
                {buatJenis ? 'Pilih jenis tersedia' : '+ Tambah jenis baru'}
              </button>
            </div>
          </section>

          <div className="border-t border-gray-100" />

          <section className="space-y-4">
            <h2 className="font-bold text-gray-900">Jumlah Stok</h2>
            <div>
              <label className="mb-2 block text-sm font-medium">Jumlah unit kostum</label>
              <input
                type="number"
                min="1"
                max="500"
                step="1"
                required
                className={fieldClass}
                value={jumlahStok}
                onChange={(e) => setJumlahStok(e.target.value)}
                placeholder="Contoh: 25"
              />
              <p className="mt-2 text-xs text-gray-500">
                Sistem membuat kode inventaris berbeda untuk setiap unit.
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-bold text-gray-900">Identitas Kostum</h2>

            <div>
              <label className="mb-2 block text-sm font-medium">Nama / Label</label>
              <input
                className={fieldClass}
                value={namaLabel}
                onChange={(e) => setNamaLabel(e.target.value)}
                placeholder="Contoh: Jaipong Merah Nomor 1"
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
                  placeholder="Contoh: Merah"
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
                  className={fieldClass}
                  value={harga}
                  onChange={(e) => setHarga(e.target.value)}
                  placeholder="50000"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Catatan</label>
              <textarea
                className={fieldClass}
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Catatan kondisi atau detail kostum..."
              />
            </div>
          </section>

          {pesan && (
            <div className={`rounded-xl p-4 text-sm ${
              berhasil
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}>
              <p className="font-semibold">
                {berhasil ? 'Berhasil' : 'Perlu diperiksa'}
              </p>
              <p className="mt-1 break-words">{pesan}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !kode}
            className="w-full rounded-xl bg-[#172b4d] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#243d65] disabled:opacity-50"
          >
            {loading ? 'Menyimpan...' : 'Simpan Kostum'}
          </button>
        </form>
      </div>
    </main>
  );
}
