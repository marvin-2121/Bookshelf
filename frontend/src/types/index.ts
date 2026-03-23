export type BookStatus = "want_to_read" | "reading" | "completed";

export interface Review {
  id: number;
  book_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  cover_url: string | null;
  open_library_key: string | null;
  date_added: string;
  status: BookStatus;
  reviews: Review[];
}

export interface HabitEntry {
  id: number;
  book_id: number | null;
  date: string;
  pages_read: number;
  minutes_read: number;
  notes: string | null;
  book?: Book | null;
}

export interface HabitStats {
  total_pages: number;
  total_minutes: number;
  current_streak: number;
  longest_streak: number;
  entries_this_month: number;
  entries_this_week: number;
}

export interface OpenLibraryBook {
  key: string;
  title: string;
  author: string;
  isbn: string | null;
  cover_url: string | null;
  cover_id: number | null;
}

export interface User {
  id: number;
  email: string;
  display_name: string;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}
