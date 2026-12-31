'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function hapusPelanggan(id: string) {
  if (!id) {
    return { success: false, message: 'ID pelanggan tidak valid.' };
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from('pelanggan')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    if (error.code === '23503') {
      return {
        success: false,
        message: 'Pelanggan tidak bisa dihapus karena masih memiliki riwayat transaksi.',
      };
    }

    return {
      success: false,
      message: `Gagal menghapus pelanggan: ${error.message}`,
    };
  }

  if (!data) {
    return {
      success: false,
      message: 'Pelanggan tidak ditemukan atau tidak memiliki izin untuk dihapus.',
    };
  }

  revalidatePath('/admin/pelanggan');

  return { success: true, message: 'Pelanggan berhasil dihapus.' };
}
