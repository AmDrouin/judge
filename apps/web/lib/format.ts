const dateFmt = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatShort = (iso: string) => shortFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => timeFmt.format(new Date(iso));
export const year = (iso: string | null) => (iso ? iso.slice(0, 4) : '');

/** Rating out of 10 as stars out of 5, with halves: 7 → "★★★½". */
export function stars(rating: number | null): string {
  if (!rating) return '';
  return '★'.repeat(Math.floor(rating / 2)) + (rating % 2 ? '½' : '');
}

export function daysUntil(iso: string): number {
  const today = new Date(new Date().toISOString().slice(0, 10));
  return Math.round((new Date(iso).getTime() - today.getTime()) / 86_400_000);
}
