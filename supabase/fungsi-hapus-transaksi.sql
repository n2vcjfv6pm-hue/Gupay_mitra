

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
