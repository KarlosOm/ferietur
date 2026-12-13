export type Status = "kan" | "helst" | "ikke";

export type Profile = {
  id: string;
  email: string;
  name: string;
  adults: number;
  children: number;
  notify: boolean;
  last_seen: string;
  /** Reiser i følget til denne personen (telles da ikke på nytt). */
  party_of: string | null;
};

export type Invite = { email: string; is_organizer: boolean };
export type InviteLink = { id: number; code: string; enabled: boolean };

export type Settings = {
  id: number;
  period_start: string | null;
  period_end: string | null;
  dates_deadline: string | null;
  house_deadline: string | null;
  dates_locked: boolean;
  houses_locked: boolean;
  chosen_start: string | null;
  chosen_end: string | null;
  chosen_house: string | null;
};

export type Availability = { user_id: string; day: string; status: Status };

export type House = {
  id: string;
  created_by: string;
  name: string;
  url: string | null;
  image_url: string | null;
  /** Flere bilder fra annonsen (det første brukes som hovedbilde). */
  images?: string[] | null;
  /** Husnummer, som i presentasjonen. Bestemmer standard sortering. */
  number?: number | null;
  /** Arkiverte hus skjules av databasen (RLS), men stemmer og kommentarer beholdes. */
  archived?: boolean;
  location: string | null;
  price_week: number | null;
  beds: number | null;
  bedrooms: number | null;
  beach_m: number | null;
  pool: boolean;
  lat: number | null;
  lng: number | null;
  description: string | null;
  created_at: string;
};

export type Rating = { user_id: string; house_id: string; stars: number };
export type Criterion = { id: string; name: string; sort: number };
export type Weight = { user_id: string; criterion_id: string; weight: number };
export type CriterionScore = { house_id: string; criterion_id: string; score: number };
export type Comment = { id: string; user_id: string; house_id: string | null; body: string; created_at: string };
export type TravelPlan = {
  user_id: string;
  from_place: string | null;
  arrival: string | null;
  departure: string | null;
  flight_info: string | null;
  has_car: boolean;
  free_seats: number;
  note: string | null;
};
export type Room = { id: string; house_id: string; name: string; beds: number; occupant_ids: string[] };
export type Activity = { id: string; created_by: string; title: string; url: string | null; note: string | null; created_at: string };
export type ActivityVote = { activity_id: string; user_id: string };
export type Task = { id: string; created_by: string; title: string; assignee: string | null; due: string | null; done: boolean; created_at: string };
export type EventRow = { id: string; user_id: string | null; text: string; link: string; created_at: string };
