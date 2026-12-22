/** An event as rendered by the calendar and the day list. */
export type EventListItem = {
  id: string;
  title: string;
  description: string;
  /** ISO timestamp. Bucket into days with eventDayKeys(), which works in Briar Chapel time on server and browser alike. */
  date: string;
  endDate: string | null;
  location: string;
  status: string;
  category?: string;
  address?: string | null;
};
