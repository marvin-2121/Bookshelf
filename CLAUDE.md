# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

Both services must run concurrently:

```bash
# Backend (from repo root) — requires venv activation first
cd backend && .venv/Scripts/activate && uvicorn main:app --reload
# → http://localhost:8000  |  API docs: http://localhost:8000/docs

# Frontend (from repo root)
cd frontend && npm run dev
# → http://localhost:5173  (Vite proxies /api → localhost:8000)
```

```bash
# Install backend deps
cd backend && pip install -r requirements.txt

# Install frontend deps
cd frontend && npm install

# Frontend production build
cd frontend && npm run build    # tsc type-check + vite build → dist/
cd frontend && npm run preview  # serve the dist/ output locally
```

No test framework is configured for either backend or frontend.

## Architecture

### Backend — FastAPI + SQLAlchemy + SQLite

```
backend/
  main.py          # App factory: CORS, router registration, startup table creation
  database.py      # SQLite engine (bookshelf.db), SessionLocal, Base, get_db dependency
  models.py        # ORM models: User, Book, Review, HabitEntry
  schemas.py       # Pydantic v2 schemas: *Create / *Update / *Out per model + auth schemas
  security.py      # JWT (python-jose) + bcrypt password hashing, token creation/decode
  routers/
    auth.py        # /api/auth — register, login, /me + get_current_user dependency
    books.py       # /api/books — CRUD + GET /search/openlibrary (async httpx)
    reviews.py     # /api/reviews — CRUD
    habits.py      # /api/habits — CRUD + GET /stats/summary (streak algorithm)
```

**Key patterns:**
- Routers use `sys.path.insert` to resolve sibling imports (models, schemas, database) — this is intentional, not a bug.
- `GET /api/books/search/openlibrary?q=` is an **async** route (uses `httpx.AsyncClient`); all other routes are sync.
- The `/stats/summary` endpoint computes streaks entirely in Python from the full `HabitEntry` table — no SQL window functions.
- SQLite DB file is created at `backend/bookshelf.db` on first startup.
- `get_current_user` in `routers/auth.py` is the shared dependency for authenticated routes — it extracts the user from a JWT Bearer token.

**Data model relationships:**
- `User` → `Book` (one-to-many, cascade delete, via `user_id` FK)
- `User` → `HabitEntry` (one-to-many, cascade delete, via `user_id` FK)
- `Book` → `Review` (one-to-many, cascade delete)
- `Book` → `HabitEntry` (one-to-many, nullable FK — entries don't require a book)

### Frontend — React 18 + TypeScript + Vite + Tailwind CSS

```
frontend/src/
  main.tsx                  # QueryClientProvider + AuthProvider + BrowserRouter entry
  App.tsx                   # Route definitions: /login | /register | / | /book/:id | /habits
  api/client.ts             # Axios instance (baseURL: /api) + JWT interceptor + typed API functions
  types/index.ts            # Shared TS interfaces: Book, Review, HabitEntry, HabitStats, User, AuthToken, etc.
  context/AuthContext.tsx    # React context: token + user state, persisted in localStorage
  components/
    ProtectedRoute.tsx      # Wraps authenticated routes — redirects to /login if no token
    Navbar.tsx, BookCard.tsx, SearchModal.tsx, ReviewForm.tsx, HabitEntryForm.tsx, StarRating.tsx
  pages/
    LoginPage.tsx, RegisterPage.tsx  # Public auth pages
    Home.tsx                # Book library grid with filter tabs (All/Want to Read/Reading/Completed)
    BookDetail.tsx           # Book hero + review CRUD inline
    HabitsPage.tsx           # Stats cards + monthly calendar heatmap + session list
```

**Key patterns:**
- All data fetching via `@tanstack/react-query` — mutations call `queryClient.invalidateQueries` to refetch.
- The Vite proxy (`/api` → `http://localhost:8000`) means all API calls use relative paths; no CORS needed in dev.
- `api/client.ts` is the single source of truth for API shapes — update it when backend schemas change. It also attaches the JWT from localStorage on every request and redirects to `/login` on 401 (except for auth endpoints).
- Auth state (token + user) is stored in localStorage under key `bookshelf_token` as a JSON object `{ token, user }`. Both `AuthContext` and the Axios interceptor read from this key.

## Authentication Flow

1. User registers/logs in via `/api/auth/register` or `/api/auth/login` → receives JWT + user object.
2. Frontend stores `{ token, user }` in localStorage and AuthContext.
3. Axios interceptor attaches `Authorization: Bearer <token>` to all subsequent requests.
4. Backend routes use `Depends(get_current_user)` to enforce auth and scope data to the authenticated user.
5. On 401 from non-auth endpoints, the Axios interceptor clears localStorage and redirects to `/login`.

## Design System

Custom Tailwind colors (defined in `tailwind.config.js`):

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#6C63FF` | Purple — CTAs, active states |
| `secondary` | `#FF6584` | Pink — accents, highlights |
| `dark` | `#0F0F1A` | Page background |
| `card` | `#1A1A2E` | Card backgrounds |
| `surface` | `#16213E` | Nested surfaces |

Glassmorphism pattern: `bg-card/80 backdrop-blur-md border border-white/10`

Status badge colors: `want_to_read` → blue, `reading` → amber, `completed` → green.

## External API

Open Library (no API key required):
- Search: `https://openlibrary.org/search.json?q={query}&fields=key,title,author_name,isbn,cover_i&limit=10`
- Cover image: `https://covers.openlibrary.org/b/id/{cover_i}-L.jpg`
