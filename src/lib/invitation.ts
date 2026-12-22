export type EventItem = {
  clientKey?: string;
  id: string;
  title: string;
  event_date: string;
  start_time: string;
  venue: string;
};

export type Draft = {
  partner_one: string;
  partner_two: string;
  city: string;
  venue: string;
  slug: string;
  events: EventItem[];
  event_date: string;
};
