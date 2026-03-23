from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
import httpx

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_db
import models
import schemas
from routers.auth import get_current_user

router = APIRouter(prefix="/api/books", tags=["books"])


@router.get("", response_model=List[schemas.BookOut])
def list_books(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Book)
        .filter(models.Book.user_id == current_user.id)
        .order_by(models.Book.date_added.desc())
        .all()
    )


@router.get("/search/openlibrary")
async def search_openlibrary(q: str = Query(..., min_length=1)):
    """Public endpoint — proxies Open Library, no DB access."""
    url = "https://openlibrary.org/search.json"
    params = {
        "q": q,
        "fields": "key,title,author_name,isbn,cover_i",
        "limit": 10,
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
        except httpx.HTTPError as e:
            raise HTTPException(status_code=502, detail=f"Open Library request failed: {str(e)}")

    results = []
    for doc in data.get("docs", []):
        cover_id = doc.get("cover_i")
        cover_url = f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg" if cover_id else None
        isbn_list = doc.get("isbn", [])
        isbn = isbn_list[0] if isbn_list else None
        authors = doc.get("author_name", [])
        author = ", ".join(authors) if authors else "Unknown Author"
        results.append(
            schemas.OpenLibraryBook(
                key=doc.get("key", ""),
                title=doc.get("title", "Untitled"),
                author=author,
                isbn=isbn,
                cover_url=cover_url,
                cover_id=cover_id,
            )
        )
    return results


@router.get("/{book_id}", response_model=schemas.BookOut)
def get_book(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    book = (
        db.query(models.Book)
        .filter(models.Book.id == book_id, models.Book.user_id == current_user.id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@router.post("", response_model=schemas.BookOut, status_code=201)
def create_book(
    book_in: schemas.BookCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    book = models.Book(**book_in.model_dump(), user_id=current_user.id)
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.put("/{book_id}", response_model=schemas.BookOut)
def update_book(
    book_id: int,
    book_in: schemas.BookUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    book = (
        db.query(models.Book)
        .filter(models.Book.id == book_id, models.Book.user_id == current_user.id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    update_data = book_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(book, key, value)
    db.commit()
    db.refresh(book)
    return book


@router.delete("/{book_id}", status_code=204)
def delete_book(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    book = (
        db.query(models.Book)
        .filter(models.Book.id == book_id, models.Book.user_id == current_user.id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    db.delete(book)
    db.commit()
