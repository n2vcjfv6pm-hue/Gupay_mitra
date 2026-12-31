
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import AksiPenyewaan from '@/components/AksiPenyewaan';
import StatusPenyewaan from '@/components/StatusPenyewaan';

export const dynamic = 'force-dynamic';

type TransaksiBaru = {
  id: string;
  nomor_transaksi: string;
  nama_pelanggan: string;
  no_hp: string | null;
  tanggal_sewa: string;
  jatuh_tempo: string;
  status: string;
  total: number;
  created_at: string;
};

type ArsipLama = {
  id: string;
  nama_penyewa: string;
  no_hp: string;
  nama_barang: string;
  tanggal_sewa: string;
  jatuh_tempo: string;
  tanggal_pengembalian: string | null;
  total_sewa: number;
  status_pembayaran: string;
  status_barang: string;
  status_pengembalian: string;
  terlambat_hari: number;
  created_at: string;
};

type ItemTabel = {
  id: string;
  nomor: string;
  pelanggan: string;
  tanggal_sewa: string;
  jatuh_tempo: string;
  total: number;
  status: string;
  sumber: 'baru' | 'arsip';
  terlambat: number;
  barang: string;
  pembayaran: string;
  pengembalian: string;
  no_hp: string;
};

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

const labelStatus = (status: string) => {
  const daftar: Record<string, string> = {
    draft: 'Draft',
    booking: 'Booking',
    dikonfirmasi: 'Dikonfirmasi',
    disewa: 'Disewa',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
    kembali: 'Kembali',
  };

  return daftar[status] || status || '-';
};

export default async function PenyewaanPage() {
  const supabase = createClient();

  const [hasilBaru, hasilArsip] = await Promise.all([
    supabase
      .from('v_ringkasan_transaksi')
      .select('*')
      .order('created_at', { ascending: false }),

    supabase
      .from('v_penyewaan')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  const transaksiBaru = (hasilBaru.data || []) as unknown as TransaksiBaru[];
  const arsipLama = (hasilArsip.data || []) as unknown as ArsipLama[];

  const dataBaru: ItemTabel[] = transaksiBaru.map((item) => ({
    id: item.id,
    nomor: item.nomor_transaksi || '-',
    pelanggan: item.nama_pelanggan || '-',
    tanggal_sewa: item.tanggal_sewa,
    jatuh_tempo: item.jatuh_tempo,
    total: Number(item.total) || 0,
    status: item.status || 'booking',
    sumber: 'baru',
    terlambat: 0,
    barang: '-',
    pembayaran: '-',
    pengembalian: '-',
    no_hp: item.no_hp || '-',
  }));

  const dataArsip: ItemTabel[] = arsipLama.map((item, index) => ({
    id: item.id,
    nomor: `ARSIP-${String(index + 1).padStart(3, '0')}`,
    pelanggan: item.nama_penyewa || '-',
    tanggal_sewa: item.tanggal_sewa,
    jatuh_tempo: item.jatuh_tempo,
    total: Number(item.total_sewa) || 0,
    status:
      item.status_barang === 'kembali'
        ? 'selesai'
        : item.status_barang || 'booking',
    sumber: 'arsip',
    terlambat: Number(item.terlambat_hari) || 0,
    barang: item.nama_barang || '-',
    pembayaran: item.status_pembayaran || '-',
    pengembalian: item.status_pengembalian || '-',
    no_hp: item.no_hp || '-',
  }));

  const daftar = [...dataBaru, ...dataArsip].sort(
    (a, b) =>
      new Date(b.tanggal_sewa).getTime() -
      new Date(a.tanggal_sewa).getTime()
  );

  const hasilDenda = await Promise.all(
    dataBaru.map(async (item) => {
      const { data, error } = await supabase.rpc(
        'ringkasan_denda_transaksi',
        { p_id: item.id }
      );

      const ringkasan = Array.isArray(data) ? data[0] : data;

      return {
        id: item.id,
        hari: Number(ringkasan?.total_hari_terlambat || 0),
        kostum: Number(ringkasan?.jumlah_kostum_terlambat || 0),
        denda: Number(ringkasan?.total_denda || 0),
        error: error?.message || null,
      };
    })
  );

  const petaDenda = new Map(
    hasilDenda.map((item) => [item.id, item])
  );

  const total = daftar.length;

  const booking = daftar.filter((item) =>
    ['booking', 'dikonfirmasi'].includes(item.status.toLowerCase())
  ).length;

  const disewa = daftar.filter(
    (item) => item.status.toLowerCase() === 'disewa'
  ).length;

  const selesai = daftar.filter(
    (item) => item.status.toLowerCase() === 'selesai'
  ).length;

  const transaksiTerlambat = daftar.filter((item) => {
    if (item.sumber === 'arsip') return item.terlambat > 0;
    return (petaDenda.get(item.id)?.kostum || 0) > 0;
  }).length;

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
            Arsip penyewaan dan transaksi terbaru dalam satu halaman.
          </p>
        </div>

        <Link
          href="/admin/penyewaan/baru"
          className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          + Buat Penyewaan
        </Link>
      </div>

      {(hasilBaru.error || hasilArsip.error) && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {hasilBaru.error && (
            <p>Transaksi baru: {hasilBaru.error.message}</p>
          )}
          {hasilArsip.error && (
            <p>Arsip lama: {hasilArsip.error.message}</p>
          )}
        </div>
      )}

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
          Total Denda Keterlambatan Transaksi Baru
        </p>
        <p className="mt-2 text-2xl font-bold text-red-600">
          {rupiah(totalDenda)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Denda arsip lama belum dihitung dalam nominal ini.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">
            Seluruh Data Penyewaan
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {dataBaru.length} transaksi baru dan {dataArsip.length} arsip lama.
          </p>
        </div>

        {daftar.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            Belum ada data penyewaan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Nomor</th>
                  <th className="px-5 py-4">Pelanggan</th>
                  <th className="px-5 py-4">No. HP</th>
                  <th className="px-5 py-4">Barang</th>
                  <th className="px-5 py-4">Tanggal Sewa</th>
                  <th className="px-5 py-4">Jatuh Tempo</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Terlambat</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Sumber</th>
                  <th className="px-5 py-4">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {daftar.map((item) => {
                  const denda = petaDenda.get(item.id);

                  return (
                    <tr key={`${item.sumber}-${item.id}`} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {item.nomor}
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {item.pelanggan}
                      </td>

                      <td className="px-5 py-4">{item.no_hp}</td>

                      <td className="px-5 py-4">{item.barang}</td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {tanggal(item.tanggal_sewa)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {tanggal(item.jatuh_tempo)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        {rupiah(item.total)}
                      </td>

                      <td className="px-5 py-4">
                        {item.sumber === 'arsip' ? (
                          item.terlambat > 0 ? (
                            <span className="font-semibold text-red-600">
                              {item.terlambat} hari
                            </span>
                          ) : '0 hari'
                        ) : (
                          denda?.hari ? (
                            <span className="font-semibold text-red-600">
                              {denda.hari} hari
                            </span>
                          ) : '0 hari'
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {item.sumber === 'baru' ? (
                          <StatusPenyewaan
                            id={item.id}
                            statusAwal={item.status}
                          />
                        ) : (
                          <span className="inline-block rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                            {labelStatus(item.status)}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {item.sumber === 'arsip' ? (
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                            Arsip Lama
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Transaksi Baru
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {item.sumber === 'baru' ? (
                          <AksiPenyewaan id={item.id} />
                        ) : (
                          <span className="text-xs text-slate-400">
                            Arsip — hanya lihat
                          </span>
                        )}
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
