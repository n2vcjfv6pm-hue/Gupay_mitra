import { createClient } from '@/lib/supabase/server';
import PelangganTable from './PelangganTable';

export const dynamic = 'force-dynamic';

export default async function PelangganPage() {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('pelanggan')
    .select('*')
    .order('created_at', { ascending: false });

  const rows = data || [];

  return (
    <main className="space-y-6">
      <div>
        <h1 className="page-heading">Database Pelanggan</h1>
        <p className="page-subtitle">
          Pilih satu atau beberapa pelanggan untuk menghapus data.
        </p>
      </div>

      {error ? (
        <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          {error.message}
        </p>
      ) : (
        <PelangganTable rows={rows} />
      )}
    </main>
  );
}
