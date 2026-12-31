import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import { createClient } from '@/lib/supabase/server';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/login');
  const { data: profil } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
  if (profil?.role !== 'admin') redirect('/');
  const { data: set } = await supabase.from('pengaturan').select('nama_sanggar').eq('id', 1).maybeSingle();
  return <div className="admin-shell"><AdminNav namaSanggar={set?.nama_sanggar || 'Gupay Mitra'} /><main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">{children}</main></div>;
}
