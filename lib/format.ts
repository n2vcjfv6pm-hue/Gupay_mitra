export function rupiah(nilai: number | string | null | undefined) {
  if (nilai === null || nilai === undefined || nilai === '') return '-';
  return 'Rp ' + Number(nilai).toLocaleString('id-ID');
}

export function tanggal(iso: string | null | undefined) {
  if (!iso) return '-';
  const bagian = iso.slice(0, 10).split('-');
  if (bagian.length !== 3) return iso;
  return bagian[2] + '/' + bagian[1] + '/' + bagian[0];
}

export function hariIni() {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

export function tambahHari(iso: string, jumlah: number) {
  const [y, m, day] = iso.split('-').map(Number);
  const d = new Date(y, m - 1, day + jumlah);
  const pad = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
