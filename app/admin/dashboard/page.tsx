import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const rp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);
const tgl = (v?: string | null) => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default async function DashboardPage() {
  const supabase = createClient();
  const { data, error } = await supabase.from('v_ringkasan_transaksi').select('*').order('created_at', { ascending: false });
  const rows: any[] = data || [];
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const monthKey = todayKey.slice(0,7);
  const active = rows.filter(r => ['booking','dikonfirmasi','disewa'].includes(String(r.status).toLowerCase()));
  const late = active.filter(r => r.jatuh_tempo && r.jatuh_tempo < todayKey);
  const due = rows.filter(r => Number(r.sisa_tagihan || 0) > 0);
  const monthRows = rows.filter(r => String(r.tanggal_sewa || '').startsWith(monthKey));
  const omzet = monthRows.reduce((s,r)=>s+Number(r.total || 0),0);
  const cards = [
    { label:'Total transaksi', value: rows.length, note:'Seluruh data penyewaan' },
    { label:'Booking & dikonfirmasi', value: rows.filter(r=>['booking','dikonfirmasi'].includes(r.status)).length, note:'Menunggu proses operasional' },
    { label:'Sedang disewa', value: rows.filter(r=>r.status==='disewa').length, note:'Kostum berada di pelanggan' },
    { label:'Terlambat', value: late.length, note:'Perlu ditindaklanjuti' },
    { label:'Omzet bulan ini', value: rp(omzet), note:'Berdasarkan tanggal sewa' },
    { label:'Belum lunas', value: due.length, note:'Masih memiliki sisa tagihan' },
  ];
  return <main className="space-y-7">
    <section className="overflow-hidden rounded-3xl bg-[#172b4d] p-7 text-white sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-200">Gupay Mitra · Management</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Ringkasan Operasional</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">Pantau transaksi, jadwal penyewaan, pembayaran, dan kondisi operasional toko dari satu tempat.</p></div><Link href="/admin/penyewaan/baru" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#172b4d]">+ Buat penyewaan</Link></div>
    </section>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Data ringkasan belum dapat dimuat: {error.message}. Pastikan view v_ringkasan_transaksi tersedia dan akses admin sudah aktif.</div>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map((c)=><div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{c.label}</p><p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{c.value}</p><p className="mt-2 text-xs text-slate-400">{c.note}</p></div>)}</section>
    <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-slate-900">Transaksi terbaru</h2><p className="mt-1 text-xs text-slate-500">Aktivitas penyewaan terakhir</p></div><Link href="/admin/penyewaan" className="text-sm font-semibold text-slate-700">Lihat semua →</Link></div>
        {rows.length ? <div className="mt-4 divide-y divide-slate-100">{rows.slice(0,7).map(r=><Link key={r.id} href={`/admin/penyewaan/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50"><div><p className="text-sm font-semibold text-slate-900">{r.nama_pelanggan || 'Pelanggan'} <span className="font-normal text-slate-400">· {r.nomor_transaksi}</span></p><p className="mt-1 text-xs text-slate-500">{tgl(r.tanggal_sewa)} · Jatuh tempo {tgl(r.jatuh_tempo)}</p></div><div className="text-right"><p className="text-sm font-bold text-slate-900">{rp(r.total)}</p><span className="text-xs text-slate-500">{r.status || '-'}</span></div></Link>)}</div> : <p className="py-10 text-center text-sm text-slate-500">Belum ada transaksi.</p>}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Perlu perhatian</h2><p className="mt-1 text-xs text-slate-500">Daftar yang perlu ditindaklanjuti</p><div className="mt-4 space-y-3">{late.slice(0,5).map(r=><Link key={r.id} href={`/admin/penyewaan/${r.id}`} className="block rounded-xl bg-rose-50 p-3"><p className="text-sm font-semibold text-rose-800">{r.nama_pelanggan}</p><p className="mt-1 text-xs text-rose-700">{r.nomor_transaksi} · Lewat jatuh tempo</p></Link>)}{due.slice(0,5).map(r=><Link key={'due'+r.id} href={`/admin/penyewaan/${r.id}`} className="block rounded-xl bg-amber-50 p-3"><p className="text-sm font-semibold text-amber-800">{r.nama_pelanggan}</p><p className="mt-1 text-xs text-amber-700">Sisa tagihan {rp(r.sisa_tagihan)}</p></Link>)}{!late.length && !due.length && <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">Tidak ada pengingat yang perlu ditindaklanjuti.</p>}</div></div>
    </section>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Penyewaan','/admin/penyewaan','Kelola transaksi'],['Inventaris','/admin/inventaris','Data kostum'],['Pelanggan','/admin/pelanggan','Database pelanggan'],['Keuangan','/admin/keuangan','Pembayaran masuk']].map(x=><Link key={x[0]} href={x[1]} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-400"><p className="font-semibold text-slate-900">{x[0]} ↗</p><p className="mt-1 text-xs text-slate-500">{x[2]}</p></Link>)}</section>
  </main>;
}
