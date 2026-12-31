import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const rp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);
const tgl = (v?: string | null) => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';

export default async function DetailPenyewaanPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data, error } = await supabase.from('v_ringkasan_transaksi').select('*').eq('id', params.id).single();
  if (error || !data) notFound();
  const { data: rincian } = await supabase.from('detail_penyewaan').select('id,harga_sewa,subtotal,kostum(kode,nama_label,ukuran)').eq('transaksi_id', params.id);
  const { data: pembayaran } = await supabase.from('pembayaran').select('id,tanggal_bayar,nominal,jenis,metode').eq('transaksi_id', params.id).order('tanggal_bayar', { ascending: false });

  return <main className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Link href="/admin/penyewaan" className="text-sm text-slate-500 hover:text-slate-900">← Data Penyewaan</Link><h1 className="mt-3 text-2xl font-bold text-slate-900">Detail Penyewaan</h1><p className="mt-1 text-sm text-slate-500">{data.nomor_transaksi}</p></div>
      <Link href={`/admin/penyewaan/${params.id}/edit`} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">Edit transaksi</Link>
    </div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[['Pelanggan',data.nama_pelanggan],['Nomor WhatsApp',data.no_hp || '-'],['Tanggal sewa',tgl(data.tanggal_sewa)],['Jatuh tempo',tgl(data.jatuh_tempo)]].map(([k,v])=><div key={k} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{k}</p><p className="mt-2 font-semibold text-slate-900">{v}</p></div>)}
    </section>
    <section className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Rincian kostum</h2>{rincian?.length ? <div className="mt-4 divide-y divide-slate-100">{rincian.map((r:any)=><div key={r.id} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{r.kostum?.nama_label || r.kostum?.kode || 'Kostum'}</p><p className="text-xs text-slate-500">{r.kostum?.kode || '-'} · {r.kostum?.ukuran || 'Ukuran -'}</p></div><b>{rp(r.subtotal)}</b></div>)}</div> : <p className="mt-4 text-sm text-slate-500">Tidak ada rincian kostum tersimpan. Transaksi ini mungkin berasal dari migrasi data lama.</p>}</div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Ringkasan pembayaran</h2><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><span className="text-slate-500">Subtotal</span><b>{rp(data.subtotal)}</b></div><div className="flex justify-between"><span className="text-slate-500">Diskon</span><b>{rp(data.diskon)}</b></div><div className="flex justify-between"><span className="text-slate-500">Total</span><b>{rp(data.total)}</b></div><div className="flex justify-between"><span className="text-slate-500">Sudah dibayar</span><b>{rp(data.sudah_dibayar)}</b></div><div className="flex justify-between border-t border-slate-100 pt-3"><span className="font-semibold">Sisa tagihan</span><b className="text-slate-900">{rp(data.sisa_tagihan)}</b></div></div></div>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Riwayat pembayaran</h2>{pembayaran?.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Tanggal</th><th>Jenis</th><th>Metode</th><th className="text-right">Nominal</th></tr></thead><tbody className="divide-y divide-slate-100">{pembayaran.map((p:any)=><tr key={p.id}><td className="py-3">{tgl(String(p.tanggal_bayar).slice(0,10))}</td><td>{p.jenis}</td><td>{p.metode}</td><td className="text-right font-semibold">{rp(p.nominal)}</td></tr>)}</tbody></table></div> : <p className="mt-3 text-sm text-slate-500">Belum ada pembayaran.</p>}</section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Catatan</h2><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{data.catatan || 'Tidak ada catatan.'}</p></section>
  </main>;
}
