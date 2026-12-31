export type StatusPembayaran = 'belum_bayar' | 'dp' | 'lunas';
export type StatusBarang = 'booking' | 'disewa' | 'kembali';
export type StatusPengembalian = 'belum_kembali' | 'sudah_kembali';

export type Penyewaan = {
  id: string;
  no: number;
  user_id: string | null;
  nama_penyewa: string;
  no_hp: string;
  nama_barang: string;
  tanggal_booking: string;
  tanggal_sewa: string;
  jatuh_tempo: string;
  tanggal_pengembalian: string | null;
  total_sewa: number;
  nominal_dp: number;
  tanggal_dp_diterima: string | null;
  status_pembayaran: StatusPembayaran;
  status_barang: StatusBarang;
  status_pengembalian: StatusPengembalian;
  keterangan: string | null;
  terlambat_hari: number;
  created_at: string;
  updated_at: string;
};

export type Pengaturan = {
  id: number;
  nama_sanggar: string;
  tarif_denda: number;
  updated_at: string;
};
