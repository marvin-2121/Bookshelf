from sqlalchemy import Column, Integer, String, Float, Text, Date, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum


class BookStatus(str, enum.Enum):
    want_to_read = "want_to_read"
    reading = "reading"
    completed = "completed"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(254), unique=True, index=True, nullable=False)
    display_name = Column(String(100), nullable=False)
    hashed_password = Column(String(200), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    books = relationship("Book", back_populates="owner", cascade="all, delete-orphan")
    habit_entries = relationship("HabitEntry", back_populates="owner", cascade="all, delete-orphan")


class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(500), nullable=False)
    author = Column(String(500), nullable=False)
    isbn = Column(String(20), nullable=True)
    cover_url = Column(String(1000), nullable=True)
    open_library_key = Column(String(200), nullable=True)
    date_added = Column(DateTime, server_default=func.now())
    status = Column(String(20), default="want_to_read", nullable=False)

    owner = relationship("User", back_populates="books")
    reviews = relationship("Review", back_populates="book", cascade="all, delete-orphan")
    habit_entries = relationship("HabitEntry", back_populates="book")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(Integer, ForeignKey("books.id"), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    book = relationship("Book", back_populates="reviews")


class HabitEntry(Base):
    __tablename__ = "habit_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    book_id = Column(Integer, ForeignKey("books.id"), nullable=True)
    date = Column(Date, nullable=False)
    pages_read = Column(Integer, default=0)
    minutes_read = Column(Integer, default=0)
    notes = Column(Text, nullable=True)

    owner = relationship("User", back_populates="habit_entries")
    book = relationship("Book", back_populates="habit_entries")
