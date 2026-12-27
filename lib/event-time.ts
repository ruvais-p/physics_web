// Campus events are entered as Indian Standard Time, regardless of the server's timezone.
export const campusZone = 'Asia/Kolkata';

export function campusInput(date = new Date()) {
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 16);
}

export function campusInstant(input: string) {
  return input ? input + '+05:30' : '';
}
