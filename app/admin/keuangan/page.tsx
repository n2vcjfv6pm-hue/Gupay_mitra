
import { createClient } from '@/lib/supabase/server';
import FormPengeluaran from '@/components/Formpengeluaran';

export const dynamic = 'force-dynamic';

const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const tanggal = (value: string | null) => {
  if (!value) return '-';

  return new Date(value + 'T00:00:00').toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default async function KeuanganPage() {
  const supabase = createClient();

  const [
    { data: pembayaran, error: pembayaranError },
    { data: pengeluaran, error: pengeluaranError },
    { data: transaksi, error: transaksiError },
  ] = await Promise.all([
    supabase
      .from('pembayaran')
      .select('*')
      .order('tanggal_bayar', { ascending: false }),

    supabase
      .from('pengeluaran')
      .select('*')
      .order('tanggal', { ascending: false }),

    supabase
      .from('v_ringkasan_transaksi')
      .select('sisa_tagihan'),
  ]);

  const pemasukan = (pembayaran || []).reduce(
    (total, item) => total + Number(item.nominal || 0),
    0
  );

  const totalPengeluaran = (pengeluaran || []).reduce(
    (total, item) => total + Number(item.nominal || 0),
    0
  );

  const saldo = pemasukan - totalPengeluaran;

  const sisaTagihan = (transaksi || []).reduce(
    (total, item) => total + Number(item.sisa_tagihan || 0),
    0
  );

  const riwayat = [
    ...(pembayaran || []).map((item) => ({
      id: item.id,
      tanggal: item.tanggal_bayar,
      keterangan: `Pembayaran ${item.jenis || ''}`,
      kategori: item.metode || '-',
      jenis: 'Pemasukan',
      nominal: Number(item.nominal || 0),
    })),

    ...(pengeluaran || []).map((item) => ({
      id: item.id,
      tanggal: item.tanggal,
      keterangan: item.keterangan || item.kategori,
      kategori: item.kategori,
      jenis: 'Pengeluaran',
      nominal: Number(item.nominal || 0),
    })),
  ].sort(
    (a, b) =>
      new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
  );

  const error = pembayaranError || pengeluaranError || transaksiError;

  return (
    <main className="space-y-6">
      <div>
        <h1 className="page-heading">Keuangan</h1>
        <p className="page-subtitle">
          Pantau pemasukan, pengeluaran, saldo, dan pembayaran penyewaan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          Gagal mengambil data: {error.message}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Pemasukan</p>
          <p className="mt-3 text-xl font-bold text-emerald-700">
            {rupiah(pemasukan)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Pengeluaran</p>
          <p className="mt-3 text-xl font-bold text-rose-600">
            {rupiah(totalPengeluaran)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Saldo Bersih</p>
          <p className={`mt-3 text-xl font-bold ${saldo >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
            {rupiah(saldo)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Sisa Tagihan Pelanggan</p>
          <p className="mt-3 text-xl font-bold text-amber-600">
            {rupiah(sisaTagihan)}
          </p>
        </div>
      </section>

   <FormPengeluaran data={pengeluaran || []} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">Riwayat Keuangan</h2>
          <p className="mt-1 text-sm text-slate-500">
            Semua pembayaran dan pengeluaran yang tercatat.
          </p>
        </div>

        {riwayat.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Belum ada riwayat keuangan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Tanggal</th>
                  <th className="px-5 py-4">Keterangan</th>
                  <th className="px-5 py-4">Kategori / Metode</th>
                  <th className="px-5 py-4">Jenis</th>
                  <th className="px-5 py-4 text-right">Nominal</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {riwayat.map((item) => (
                  <tr key={`${item.jenis}-${item.id}`} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4">
                      {tanggal(item.tanggal)}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {item.keterangan}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {item.kategori}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                        item.jenis === 'Pemasukan'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {item.jenis}
                      </span>
                    </td>
                    <td className={`whitespace-nowrap px-5 py-4 text-right font-semibold ${
                      item.jenis === 'Pemasukan'
                        ? 'text-emerald-700'
                        : 'text-rose-600'
                    }`}>
                      {item.jenis === 'Pemasukan' ? '+' : '-'} {rupiah(item.nominal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
