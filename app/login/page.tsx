
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setPesan('');
    setLoading(true);

    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: sandi,
    });

    if (error || !data.user) {
      setPesan('Gagal masuk: ' + (error?.message || 'Akun tidak ditemukan.'));
      setLoading(false);
      return;
    }

    // Periksa role pengguna
    const { data: profil, error: profilError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profilError) {
      setPesan('Gagal membaca profil akun. Silakan coba lagi.');
      await supabase.auth.signOut();
      setLoading(false);
      return;
    }

    setLoading(false);

    if (profil?.role === 'admin') {
      router.replace('/admin/dashboard');
    } else {
      router.replace('/');
    }

    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <h1 className="page-heading">Masuk</h1>
      <p className="mt-1 text-sm text-slate-500">
        Gunakan email dan kata sandi akun Anda.
      </p>

      <form onSubmit={masuk} className="card mt-6 space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Kata Sandi</label>
          <input
            type="password"
            className="input"
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            required
          />
        </div>

        {pesan && (
          <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">
            {pesan}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-500">
        Belum punya akun?{' '}
        <Link href="/daftar" className="font-semibold text-slate-900 underline">
          Daftar di sini
        </Link>
      </p>

      <p className="mt-2 text-sm">
        <Link href="/" className="text-slate-500 underline">
          Kembali ke beranda
        </Link>
      </p>
    </div>
  );
}
