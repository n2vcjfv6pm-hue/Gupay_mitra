import Link from 'next/link';

export default function Navbar({ namaSanggar = 'Gupay Mitra' }: { namaSanggar?: string }) {
  return <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
    <Link href="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#172b4d] text-xs font-extrabold tracking-tight text-white">GM</span><span><span className="block text-sm font-bold tracking-tight text-slate-900">{namaSanggar}</span><span className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Sewa kostum & perlengkapan</span></span></Link>
    <nav className="flex flex-wrap items-center gap-1 text-sm font-semibold"><Link href="/" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900">Beranda</Link><Link href="/booking" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900">Ajukan booking</Link><Link href="/booking-saya" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900">Booking saya</Link><Link href="/login" className="ml-1 rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50">Masuk</Link><Link href="/daftar" className="ml-1 rounded-lg bg-[#172b4d] px-3.5 py-2 text-white hover:bg-[#223d68]">Daftar</Link></nav>
  </div></header>;
}
