import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import FormEditPenyewaan from '@/components/FormEditPenyewaan';

export const dynamic = 'force-dynamic';

export default async function EditPenyewaanPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: transaksi, error: transaksiError } = await supabase
    .from('transaksi_penyewaan')
    .select('*')
    .eq('id', params.id)
    .single();

  if (transaksiError || !transaksi) notFound();

  const [
    pelangganResult,
    detailResult,
    inventarisResult,
    pembayaranResult,
    pengembalianResult,
  ] = await Promise.all([
    supabase
      .from('pelanggan')
      .select('*')
      .eq('id', transaksi.pelanggan_id)
      .single(),

    supabase
      .from('detail_penyewaan')
      .select('id, kostum_id, harga_sewa, subtotal')
      .eq('transaksi_id', params.id),

    supabase
      .from('v_ketersediaan_kostum')
      .select('*')
      .order('kode'),

    supabase
      .from('pembayaran')
      .select('nominal')
      .eq('transaksi_id', params.id),

    supabase
      .from('pengembalian')
      .select('id')
      .eq('transaksi_id', params.id),
  ]);

  if (pelangganResult.error || !pelangganResult.data) notFound();

  if (detailResult.error) {
    throw new Error('Gagal mengambil detail kostum: ' + detailResult.error.message);
  }

  if (inventarisResult.error) {
    throw new Error('Gagal mengambil inventaris: ' + inventarisResult.error.message);
  }

  if (pembayaranResult.error) {
    throw new Error('Gagal mengambil pembayaran: ' + pembayaranResult.error.message);
  }

  if (pengembalianResult.error) {
    throw new Error('Gagal mengambil riwayat pengembalian: ' + pengembalianResult.error.message);
  }

  const sudahDibayar = (pembayaranResult.data || []).reduce(
    (total, item) => total + Number(item.nominal || 0),
    0
  );

  return (
    <main className="mx-auto max-w-4xl space-y-5">
      <FormEditPenyewaan
        transaksi={transaksi}
        pelanggan={pelangganResult.data}
        detailAwal={detailResult.data || []}
        inventarisAwal={inventarisResult.data || []}
        sudahDibayar={sudahDibayar}
        adaRiwayatPengembalian={(pengembalianResult.data || []).length > 0}
      />
    </main>
  );
}
