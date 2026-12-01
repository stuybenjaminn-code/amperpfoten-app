const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WT_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MON_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const mittag = (iso: string) => new Date(iso + 'T12:00:00');
const zwei = (n: number) => String(n).padStart(2, '0');

/** 2026-12-03 aus einem Datum, in Ortszeit. */
export const iso = (d: Date) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;

export const plusTage = (isoTag: string, tage: number) => {
  const d = mittag(isoTag);
  d.setDate(d.getDate() + tage);
  return iso(d);
};

export const heuteIso = () => iso(new Date());

/** Do, 03.12. */
export const tagKurz = (s: string) => `${WT[mittag(s).getDay()]}, ${s.slice(8)}.${s.slice(5, 7)}.`;

/** Donnerstag, 3. Dezember */
export const tagLang = (s: string) => {
  const d = mittag(s);
  return `${WT_LANG[d.getDay()]}, ${d.getDate()}. ${MON_LANG[d.getMonth()]}`;
};

export const tagTeile = (s: string) => {
  const d = mittag(s);
  return { wt: WT[d.getDay()], tag: `${d.getDate()}. ${MON[d.getMonth()]}` };
};

export const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
