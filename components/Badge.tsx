export default function Badge({
  teks,
  warna = 'slate',
}: {
  teks: string;
  warna?: 'slate' | 'green' | 'amber' | 'red' | 'blue';
}) {
  const peta: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-rose-100 text-rose-700',
    blue: 'bg-sky-100 text-sky-700',
  };
  return (
    <span className={'inline-block rounded-full px-2 py-0.5 text-xs font-semibold ' + peta[warna]}>
      {teks}
    </span>
  );
}
