from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime, date


# ─── Book Schemas ────────────────────────────────────────────────────────────

class BookBase(BaseModel):
    title: str
    author: str
    isbn: Optional[str] = None
    cover_url: Optional[str] = None
    open_library_key: Optional[str] = None
    status: str = "want_to_read"


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    cover_url: Optional[str] = None
    open_library_key: Optional[str] = None
    status: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    book_id: int
    rating: int
    comment: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BookOut(BaseModel):
    id: int
    title: str
    author: str
    isbn: Optional[str] = None
    cover_url: Optional[str] = None
    open_library_key: Optional[str] = None
    date_added: datetime
    status: str
    reviews: List[ReviewOut] = []

    class Config:
        from_attributes = True


# ─── Review Schemas ───────────────────────────────────────────────────────────

class ReviewBase(BaseModel):
    book_id: int
    rating: int = Field(..., ge=1, le=10)
    comment: Optional[str] = None


class ReviewCreate(ReviewBase):
    pass


class ReviewUpdate(BaseModel):
    rating: Optional[int] = Field(None, ge=1, le=10)
    comment: Optional[str] = None


# ─── HabitEntry Schemas ───────────────────────────────────────────────────────

class HabitEntryBase(BaseModel):
    book_id: Optional[int] = None
    date: date
    pages_read: int = 0
    minutes_read: int = 0
    notes: Optional[str] = None


class HabitEntryCreate(HabitEntryBase):
    pass


class HabitEntryUpdate(BaseModel):
    book_id: Optional[int] = None
    date: Optional[date] = None
    pages_read: Optional[int] = None
    minutes_read: Optional[int] = None
    notes: Optional[str] = None


class HabitEntryOut(BaseModel):
    id: int
    book_id: Optional[int] = None
    date: date
    pages_read: int
    minutes_read: int
    notes: Optional[str] = None
    book: Optional[BookOut] = None

    class Config:
        from_attributes = True


# ─── Stats Schema ─────────────────────────────────────────────────────────────

class HabitStats(BaseModel):
    total_pages: int
    total_minutes: int
    current_streak: int
    longest_streak: int
    entries_this_month: int
    entries_this_week: int


# ─── Open Library Schema ──────────────────────────────────────────────────────

class OpenLibraryBook(BaseModel):
    key: str
    title: str
    author: str
    isbn: Optional[str] = None
    cover_url: Optional[str] = None
    cover_id: Optional[int] = None


# ─── Auth Schemas ─────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: str
    display_name: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    display_name: str
    created_at: datetime

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
