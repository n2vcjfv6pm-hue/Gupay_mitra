
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import AksiPenyewaan from '@/components/AksiPenyewaan';
import StatusPenyewaan from '@/components/StatusPenyewaan';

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

export default async function PenyewaanPage() {
  const supabase = createClient();

  const { data: transaksi, error } = await supabase
    .from('v_ringkasan_transaksi')
    .select('*')
    .order('created_at', { ascending: false });

  const daftar = transaksi || [];

  const hasilDenda = await Promise.all(
    daftar.map(async (item) => {
      const { data, error: errorDenda } = await supabase.rpc(
        'ringkasan_denda_transaksi',
        { p_id: item.id }
      );

      const ringkasan = Array.isArray(data) ? data[0] : data;

      return {
        id: item.id,
        hari: Number(ringkasan?.total_hari_terlambat || 0),
        kostum: Number(ringkasan?.jumlah_kostum_terlambat || 0),
        denda: Number(ringkasan?.total_denda || 0),
        error: errorDenda?.message || null,
      };
    })
  );

  const petaDenda = new Map(
    hasilDenda.map((item) => [item.id, item])
  );

  const total = daftar.length;

  const booking = daftar.filter((item) =>
    ['booking', 'dikonfirmasi'].includes(
      String(item.status || '').toLowerCase()
    )
  ).length;

  const disewa = daftar.filter(
    (item) => String(item.status || '').toLowerCase() === 'disewa'
  ).length;

  const selesai = daftar.filter(
    (item) => String(item.status || '').toLowerCase() === 'selesai'
  ).length;

  const transaksiTerlambat = hasilDenda.filter(
    (item) => item.kostum > 0
  ).length;

  const totalDenda = hasilDenda.reduce(
    (jumlah, item) => jumlah + item.denda,
    0
  );

  return (
    <main className="min-h-screen space-y-7 bg-slate-50 p-4 text-slate-800 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            MANAGEMENT GUPAY MITRA
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Data Penyewaan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola seluruh transaksi penyewaan kostum.
          </p>
        </div>

        <Link
          href="/admin/penyewaan/baru"
          className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          + Buat Penyewaan
        </Link>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: 'Total Transaksi', value: total },
          { label: 'Booking', value: booking },
          { label: 'Sedang Disewa', value: disewa },
          { label: 'Selesai', value: selesai },
          { label: 'Terlambat', value: transaksiTerlambat },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">
          Total Denda Keterlambatan Berjalan
        </p>
        <p className="mt-2 text-2xl font-bold text-red-600">
          {rupiah(totalDenda)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Dihitung berdasarkan kostum yang belum dikembalikan.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">Seluruh Transaksi</h2>
          <p className="mt-1 text-xs text-slate-500">
            {total} transaksi tercatat dalam sistem.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Ubah status langsung melalui pilihan pada tabel.
          </p>
        </div>

        {error ? (
          <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Gagal mengambil data penyewaan: {error.message}
          </div>
        ) : daftar.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-semibold text-slate-700">
              Belum ada transaksi penyewaan.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Transaksi yang tersimpan akan muncul di halaman ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1350px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Nomor Transaksi</th>
                  <th className="px-5 py-4">Pelanggan</th>
                  <th className="px-5 py-4">Tanggal Sewa</th>
                  <th className="px-5 py-4">Jatuh Tempo</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Hari Terlambat</th>
                  <th className="px-5 py-4">Kostum Terlambat</th>
                  <th className="px-5 py-4">Denda</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {daftar.map((item) => {
                  const denda = petaDenda.get(item.id);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {item.nomor_transaksi || '-'}
                      </td>

                      <td className="px-5 py-4">
                        {item.nama_pelanggan || '-'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {tanggal(item.tanggal_sewa)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {tanggal(item.jatuh_tempo)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        {rupiah(Number(item.total) || 0)}
                      </td>

                      <td className="px-5 py-4">
                        {denda?.hari ? (
                          <span className="font-semibold text-red-600">
                            {denda.hari} hari
                          </span>
                        ) : (
                          <span className="text-slate-400">0 hari</span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {denda?.kostum || 0} kostum
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-red-600">
                        {rupiah(denda?.denda || 0)}
                        {denda?.error && (
                          <p className="mt-1 text-xs font-normal text-red-500">
                            Gagal menghitung denda
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <StatusPenyewaan
                          id={item.id}
                          statusAwal={item.status}
                        />
                      </td>

                      <td className="px-5 py-4">
                        <AksiPenyewaan id={item.id} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
