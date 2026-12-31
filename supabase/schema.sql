-- PERINGATAN: Ini adalah skema bootstrap/legacy awal.
-- Database aktif Gupay Mitra telah berkembang menggunakan tabel transaksi baru.
-- Jangan jalankan ulang seluruh file ini pada database produksi yang sudah berisi data.
-- Gunakan supabase/fungsi-hapus-transaksi.sql hanya untuk menambahkan RPC hapus terbaru.

-- ============================================================
-- GUPAY MITRA - Skema database penyewaan kostum
-- Tempel seluruh isi file ini di Supabase > SQL Editor > Run
-- ============================================================

-- 1. PROFIL PENGGUNA -----------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null default '',
  no_hp text not null default '',
  role text not null default 'pelanggan' check (role in ('admin', 'pelanggan')),
  created_at timestamptz not null default now()
);

-- 2. PENGATURAN (hanya 1 baris, id = 1) ----------------------
create table if not exists public.pengaturan (
  id int primary key default 1 check (id = 1),
  nama_sanggar text not null default 'Gupay Mitra',
  tarif_denda numeric(12, 2) not null default 10000,
  updated_at timestamptz not null default now()
);

insert into public.pengaturan (id) values (1) on conflict (id) do nothing;

-- 3. PENYEWAAN -----------------------------------------------
create table if not exists public.penyewaan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  nama_penyewa text not null,
  no_hp text not null,
  nama_barang text not null,
  tanggal_booking date not null default current_date,
  tanggal_sewa date not null,
  jatuh_tempo date not null,
  tanggal_pengembalian date,
  total_sewa numeric(12, 2) not null default 0,
  nominal_dp numeric(12, 2) not null default 0,
  tanggal_dp_diterima date,
  status_pembayaran text not null default 'belum_bayar'
    check (status_pembayaran in ('belum_bayar', 'dp', 'lunas')),
  status_barang text not null default 'booking'
    check (status_barang in ('booking', 'disewa', 'kembali')),
  status_pengembalian text not null default 'belum_kembali'
    check (status_pengembalian in ('belum_kembali', 'sudah_kembali')),
  keterangan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jatuh_tempo_setelah_sewa check (jatuh_tempo >= tanggal_sewa)
);

-- 4. VIEW: nomor urut + hitung hari terlambat ----------------
create or replace view public.v_penyewaan
with (security_invoker = true) as
select
  row_number() over (order by p.tanggal_sewa asc, p.created_at asc) as no,
  p.id,
  p.user_id,
  p.nama_penyewa,
  p.no_hp,
  p.nama_barang,
  p.tanggal_booking,
  p.tanggal_sewa,
  p.jatuh_tempo,
  p.tanggal_pengembalian,
  p.total_sewa,
  p.nominal_dp,
  p.tanggal_dp_diterima,
  p.status_pembayaran,
  p.status_barang,
  p.status_pengembalian,
  p.keterangan,
  p.created_at,
  p.updated_at,
  greatest(0, case
    when p.tanggal_pengembalian is not null then (p.tanggal_pengembalian - p.jatuh_tempo)
    else (current_date - p.jatuh_tempo)
  end) as terlambat_hari
from public.penyewaan p;

grant select on public.v_penyewaan to authenticated;

-- 5. FUNGSI BANTU -------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_penyewaan_updated on public.penyewaan;
create trigger trg_penyewaan_updated
before update on public.penyewaan
for each row execute function public.set_updated_at();

drop trigger if exists trg_pengaturan_updated on public.pengaturan;
create trigger trg_pengaturan_updated
before update on public.pengaturan
for each row execute function public.set_updated_at();

-- profil otomatis dibuat saat pengguna mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, no_hp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', ''),
    coalesce(new.raw_user_meta_data ->> 'no_hp', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- booking dari pelanggan (status ditentukan sistem)
create or replace function public.create_booking(
  p_nama_penyewa text,
  p_no_hp text,
  p_nama_barang text,
  p_tanggal_sewa date,
  p_jatuh_tempo date,
  p_keterangan text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Silakan masuk terlebih dahulu';
  end if;

  if p_nama_barang is null or length(trim(p_nama_barang)) = 0 then
    raise exception 'Nama barang wajib diisi';
  end if;

  if p_jatuh_tempo < p_tanggal_sewa then
    raise exception 'Jatuh tempo tidak boleh lebih awal dari tanggal sewa';
  end if;

  insert into public.penyewaan (
    user_id, nama_penyewa, no_hp, nama_barang,
    tanggal_sewa, jatuh_tempo, keterangan
  )
  values (
    auth.uid(), trim(p_nama_penyewa), trim(p_no_hp), trim(p_nama_barang),
    p_tanggal_sewa, p_jatuh_tempo, coalesce(p_keterangan, '')
  )
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.create_booking(text, text, text, date, date, text) to authenticated;

-- denda = hari terlambat x tarif denda
create or replace function public.denda_penyewaan(p_id uuid)
returns numeric
language sql
stable
set search_path = public
as $$
  select v.terlambat_hari * coalesce((select tarif_denda from public.pengaturan where id = 1), 0)
  from public.v_penyewaan v
  where v.id = p_id;
$$;

grant execute on function public.denda_penyewaan(uuid) to authenticated;

-- 6. ROW LEVEL SECURITY -------------------------------------
alter table public.profiles enable row level security;
alter table public.pengaturan enable row level security;
alter table public.penyewaan enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select using (auth.uid() = id or public.is_admin());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists pengaturan_select on public.pengaturan;
create policy pengaturan_select on public.pengaturan
for select using (true);

drop policy if exists pengaturan_update on public.pengaturan;
create policy pengaturan_update on public.pengaturan
for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists penyewaan_select on public.penyewaan;
create policy penyewaan_select on public.penyewaan
for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists penyewaan_insert_pelanggan on public.penyewaan;
create policy penyewaan_insert_pelanggan on public.penyewaan
for insert with check (
  auth.uid() = user_id
  and status_pembayaran = 'belum_bayar'
  and status_barang = 'booking'
  and status_pengembalian = 'belum_kembali'
);

drop policy if exists penyewaan_insert_admin on public.penyewaan;
create policy penyewaan_insert_admin on public.penyewaan
for insert with check (public.is_admin());

drop policy if exists penyewaan_update_admin on public.penyewaan;
create policy penyewaan_update_admin on public.penyewaan
for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists penyewaan_delete_admin on public.penyewaan;
create policy penyewaan_delete_admin on public.penyewaan
for delete using (public.is_admin());

-- 7. JADIKAN AKUN ANDA ADMIN --------------------------------
-- 1) Daftar dulu lewat halaman /daftar
-- 2) Ganti email di bawah, lalu jalankan baris update ini:
--
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'email-anda@contoh.com');
--
-- selesai


-- 8. PENGHAPUSAN TRANSAKSI BARU (GUPAY MITRA)
-- Aman: hanya admin, menolak transaksi yang sudah memiliki pengembalian.
create or replace function public.hapus_transaksi_penyewaan(p_transaksi_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak. Hanya admin yang dapat menghapus transaksi.';
  end if;

  if not exists (
    select 1 from public.transaksi_penyewaan
    where id = p_transaksi_id
  ) then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  if exists (
    select 1 from public.pengembalian
    where transaksi_id = p_transaksi_id
  ) then
    raise exception 'Transaksi tidak dapat dihapus karena memiliki riwayat pengembalian.';
  end if;

  delete from public.pembayaran where transaksi_id = p_transaksi_id;
  delete from public.detail_penyewaan where transaksi_id = p_transaksi_id;
  delete from public.transaksi_penyewaan where id = p_transaksi_id;
end;
$$;

grant execute on function public.hapus_transaksi_penyewaan(uuid) to authenticated;
