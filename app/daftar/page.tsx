'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function DaftarPage() {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [hp, setHp] = useState('');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [pesan, setPesan] = useState('');
  const [sukses, setSukses] = useState(false);
  const [loading, setLoading] = useState(false);

  async function daftar(e: React.FormEvent) {
    e.preventDefault();
    setPesan('');
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: sandi,
      options: { data: { nama, no_hp: hp } },
    });
    setLoading(false);
    if (error) {
      setPesan('Gagal daftar: ' + error.message);
      return;
    }
    if (data.session) {
      router.push('/booking');
      router.refresh();
      return;
    }
    setSukses(true);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <h1 className="page-heading">Daftar Akun</h1>
      <p className="mt-1 text-sm text-slate-500">Akun pelanggan untuk mengajukan booking kostum.</p>

      {sukses ? (
        <div className="card mt-6">
          <p className="font-semibold text-emerald-700">Pendaftaran berhasil.</p>
          <p className="mt-2 text-sm text-slate-600">
            Cek email untuk verifikasi, lalu masuk lewat halaman login.
          </p>
          <Link href="/login" className="btn-primary mt-4">Ke Halaman Masuk</Link>
        </div>
      ) : (
        <form onSubmit={daftar} className="card mt-6 space-y-4">
          <div>
            <label className="label">Nama Lengkap</label>
            <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} required />
          </div>
          <div>
            <label className="label">No / HP</label>
            <input className="input" value={hp} onChange={(e) => setHp(e.target.value)} required />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label">Kata Sandi</label>
            <input
              type="password"
              className="input"
              minLength={6}
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              required
            />
          </div>
          {pesan && <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{pesan}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Memproses...' : 'Daftar'}
          </button>
        </form>
      )}

      <p className="mt-4 text-sm text-slate-500">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-semibold text-slate-900 underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
