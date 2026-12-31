import { createClient } from '@/lib/supabase/server';
import HapusPelangganButton from './HapusPelangganButton';

export const dynamic = 'force-dynamic';

export default async function PelangganPage() {
  const s = createClient();

  const { data, error } = await s
    .from('pelanggan')
    .select('*')
    .order('created_at', { ascending: false });

  const rows = data || [];

  return (
    <main className="space-y-6">
      <div>
        <h1 className="page-heading">Database Pelanggan</h1>
        <p className="page-subtitle">
          Daftar pelanggan yang tercatat dalam transaksi Gupay Mitra.
        </p>
      </div>

      {error ? (
        <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          {error.message}
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5">
            <p className="text-sm text-slate-500">
              {rows.length} pelanggan tercatat
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Nama</th>
                  <th className="px-5 py-4">Nomor HP</th>
                  <th className="px-5 py-4">Alamat</th>
                  <th className="px-5 py-4">Catatan</th>
                  <th className="px-5 py-4 text-right">Tindakan</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rows.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {r.nama}
                    </td>
                    <td className="px-5 py-4">{r.no_hp}</td>
                    <td className="px-5 py-4">{r.alamat || '-'}</td>
                    <td className="px-5 py-4">{r.catatan || '-'}</td>
                    <td className="px-5 py-4 text-right">
                      <HapusPelangganButton id={r.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!rows.length && (
            <p className="p-10 text-center text-sm text-slate-500">
              Belum ada pelanggan.
            </p>
          )}
        </section>
      )}
    </main>
  );
}
