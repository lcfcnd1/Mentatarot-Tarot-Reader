export interface UserRow {
  id: string;
  email: string;
  password_hash: string | null;
  name: string | null;
  google_sub: string | null;
  role: "user" | "admin";
  created_at: string;
}

export interface ReadingTypeRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_ars: number;
  card_count: number;
  prompt_template: string;
  active: number;
  sort_order: number;
}

export interface FormFieldRow {
  id: string;
  reading_type_id: string;
  field_type: "text" | "textarea" | "date" | "select";
  label: string;
  placeholder: string | null;
  required: number;
  options_json: string | null;
  sort_order: number;
}

export interface OrderRow {
  id: string;
  user_id: string;
  reading_type_id: string;
  status: "pending" | "paid" | "generating" | "completed" | "failed";
  price_ars: number;
  snapshot: string | null;
  rejected: number;
  generation_id: string | null;
  created_at: string;
  updated_at: string;
  answers_json: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  paid_at: string | null;
}

export interface ReadingRow {
  id: string;
  order_id: string;
  user_id: string;
  reading_type_id: string;
  cards_json: string;
  content_json: string;
  created_at: string;
}