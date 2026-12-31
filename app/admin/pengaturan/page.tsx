import FormPengaturan from '@/components/FormPengaturan';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function PengaturanPage() {
  const supabase = createClient();
  const { data } = await supabase
    .from('pengaturan')
    .select('nama_sanggar, tarif_denda')
    .eq('id', 1)
    .maybeSingle();

  return (
    <div>
      <h1 className="page-heading">Pengaturan</h1>
      <p className="page-subtitle mb-6">Atur identitas sanggar dan tarif denda keterlambatan.</p>
      <FormPengaturan
        namaAwal={data?.nama_sanggar || 'Gupay Mitra'}
        tarifAwal={Number(data?.tarif_denda || 0)}
      />
    </div>
  );
}
