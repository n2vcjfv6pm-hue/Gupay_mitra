import Navbar from '@/components/Navbar';
import FormBooking from '@/components/FormBooking';
import { createClient } from '@/lib/supabase/server';

export default async function BookingPage() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: profil } = await supabase
    .from('profiles')
    .select('nama, no_hp')
    .eq('id', auth.user?.id || '')
    .maybeSingle();

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="page-heading">Ajukan booking</h1>
        <p className="page-subtitle mb-6">
          Isi data penyewa dan barang yang akan disewa. Admin akan mengonfirmasi ketersediaan.
        </p>
        <FormBooking namaAwal={profil?.nama || ''} hpAwal={profil?.no_hp || ''} />
      </main>
    </div>
  );
}
