import axios from "axios";
import type {
  Book,
  Review,
  HabitEntry,
  HabitStats,
  OpenLibraryBook,
  BookStatus,
  AuthToken,
} from "../types";

const TOKEN_KEY = "bookshelf_token";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const raw = localStorage.getItem(TOKEN_KEY);
  if (raw) {
    try {
      const { token } = JSON.parse(raw);
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // ignore malformed entry
    }
  }
  return config;
});

// On 401, clear auth state and redirect to login — but not for auth endpoints
// themselves (wrong password returns 401 and should stay on the login page).
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url: string = error.config?.url ?? "";
    const isAuthEndpoint = url.startsWith("/auth/");
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const registerUser = async (payload: {
  email: string;
  display_name: string;
  password: string;
}): Promise<AuthToken> => {
  const { data } = await api.post<AuthToken>("/auth/register", payload);
  return data;
};

export const loginUser = async (payload: {
  email: string;
  password: string;
}): Promise<AuthToken> => {
  const { data } = await api.post<AuthToken>("/auth/login", payload);
  return data;
};

// ─── Books ────────────────────────────────────────────────────────────────────

export const getBooks = async (): Promise<Book[]> => {
  const { data } = await api.get<Book[]>("/books");
  return data;
};

export const getBook = async (id: number): Promise<Book> => {
  const { data } = await api.get<Book>(`/books/${id}`);
  return data;
};

export const createBook = async (payload: {
  title: string;
  author: string;
  isbn?: string | null;
  cover_url?: string | null;
  open_library_key?: string | null;
  status: BookStatus;
}): Promise<Book> => {
  const { data } = await api.post<Book>("/books", payload);
  return data;
};

export const updateBook = async (
  id: number,
  payload: Partial<{
    title: string;
    author: string;
    isbn: string | null;
    cover_url: string | null;
    open_library_key: string | null;
    status: BookStatus;
  }>
): Promise<Book> => {
  const { data } = await api.put<Book>(`/books/${id}`, payload);
  return data;
};

export const deleteBook = async (id: number): Promise<void> => {
  await api.delete(`/books/${id}`);
};

export const searchOpenLibrary = async (
  q: string
): Promise<OpenLibraryBook[]> => {
  const { data } = await api.get<OpenLibraryBook[]>(
    "/books/search/openlibrary",
    { params: { q } }
  );
  return data;
};

// ─── Reviews ──────────────────────────────────────────────────────────────────

export const getReviews = async (): Promise<Review[]> => {
  const { data } = await api.get<Review[]>("/reviews");
  return data;
};

export const createReview = async (payload: {
  book_id: number;
  rating: number;
  comment?: string | null;
}): Promise<Review> => {
  const { data } = await api.post<Review>("/reviews", payload);
  return data;
};

export const updateReview = async (
  id: number,
  payload: { rating?: number; comment?: string | null }
): Promise<Review> => {
  const { data } = await api.put<Review>(`/reviews/${id}`, payload);
  return data;
};

export const deleteReview = async (id: number): Promise<void> => {
  await api.delete(`/reviews/${id}`);
};

// ─── Habits ───────────────────────────────────────────────────────────────────

export const getHabits = async (params?: {
  year?: number;
  month?: number;
}): Promise<HabitEntry[]> => {
  const { data } = await api.get<HabitEntry[]>("/habits", { params });
  return data;
};

export const getHabitStats = async (): Promise<HabitStats> => {
  const { data } = await api.get<HabitStats>("/habits/stats/summary");
  return data;
};

export const createHabitEntry = async (payload: {
  book_id?: number | null;
  date: string;
  pages_read: number;
  minutes_read: number;
  notes?: string | null;
}): Promise<HabitEntry> => {
  const { data } = await api.post<HabitEntry>("/habits", payload);
  return data;
};

export const updateHabitEntry = async (
  id: number,
  payload: Partial<{
    book_id: number | null;
    date: string;
    pages_read: number;
    minutes_read: number;
    notes: string | null;
  }>
): Promise<HabitEntry> => {
  const { data } = await api.put<HabitEntry>(`/habits/${id}`, payload);
  return data;
};

export const deleteHabitEntry = async (id: number): Promise<void> => {
  await api.delete(`/habits/${id}`);
};
