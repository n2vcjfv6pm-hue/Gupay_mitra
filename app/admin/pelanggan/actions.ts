'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function hapusPelangganMassal(ids: string[]) {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) {
    return { success: false, deleted: 0, protected: 0, failed: 0, message: 'Pilihan pelanggan tidak valid.' };
  }

  const supabase = createClient();
  const uniqueIds = Array.from(new Set(ids));

  let deleted = 0;
  let protectedCount = 0;
  let failed = 0;

  for (const id of uniqueIds) {
    const { data, error } = await supabase
      .from('pelanggan')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error?.code === '23503') {
      protectedCount++;
    } else if (error) {
      failed++;
    } else if (data) {
      deleted++;
    } else {
      failed++;
    }
  }

  if (deleted > 0) {
    revalidatePath('/admin/pelanggan');
  }

  return {
    success: deleted > 0,
    deleted,
    protected: protectedCount,
    failed,
    message: `Berhasil menghapus ${deleted} pelanggan. ${protectedCount} pelanggan dilewati karena memiliki riwayat transaksi. ${failed} gagal dihapus atau tidak memiliki izin.`
  };
}
