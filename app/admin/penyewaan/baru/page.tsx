import FormTambah from '@/components/FormTambah';

export default function TambahPenyewaanPage() {
  return (
    <div>
      <h1 className="page-heading">Tambah penyewaan</h1>
      <p className="page-subtitle mb-6">Lengkapi informasi penyewa, barang, jadwal, dan pembayaran.</p>
      <FormTambah />
    </div>
  );
}
