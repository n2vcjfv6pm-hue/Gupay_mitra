
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import TombolKeluar from './TombolKeluar';

const menu = [
  { href: '/admin/dashboard', label: 'Ringkasan' },
  { href: '/admin/penyewaan', label: 'Penyewaan' },
  { href: '/admin/kalender', label: 'Kalender' },
  { href: '/admin/inventaris', label: 'Inventaris' },
  { href: '/admin/pelanggan', label: 'Pelanggan' },
  { href: '/admin/keuangan', label: 'Keuangan' },
  { href: '/admin/laporan', label: 'Laporan' },
  { href: '/admin/pengaturan', label: 'Pengaturan' },
];

export default function AdminNav({
  namaSanggar = 'Gupay Mitra',
}: {
  namaSanggar?: string;
}) {
  const pathname = usePathname();

  return (
    <header className="admin-topbar">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#172b4d] text-sm font-extrabold tracking-tight text-white">
            GM
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-slate-900">
              {namaSanggar}
            </span>
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">
              Panel pengelola
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <nav className="admin-nav-scroll flex items-center gap-1">
            {menu.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="admin-nav-link"
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <span className="hidden h-7 w-px bg-slate-200 sm:block" />
          <TombolKeluar />
        </div>
      </div>
    </header>
  );
}
