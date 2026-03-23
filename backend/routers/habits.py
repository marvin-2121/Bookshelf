from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date, timedelta

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_db
import models
import schemas
from routers.auth import get_current_user

router = APIRouter(prefix="/api/habits", tags=["habits"])


@router.get("/stats/summary", response_model=schemas.HabitStats)
def get_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    entries = (
        db.query(models.HabitEntry)
        .filter(models.HabitEntry.user_id == current_user.id)
        .all()
    )

    total_pages = sum(e.pages_read for e in entries)
    total_minutes = sum(e.minutes_read for e in entries)

    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    entries_this_week = sum(1 for e in entries if e.date >= week_start)
    entries_this_month = sum(1 for e in entries if e.date >= month_start)

    # Compute streaks
    reading_dates = sorted({e.date for e in entries}, reverse=True)

    current_streak = 0
    if reading_dates:
        cursor = today
        for rd in reading_dates:
            if rd == cursor or rd == cursor - timedelta(days=1):
                if rd != cursor:
                    cursor = rd
                current_streak += 1
                cursor = rd - timedelta(days=1)
            else:
                break

    longest_streak = 0
    if reading_dates:
        asc_dates = sorted(reading_dates)
        streak = 1
        max_streak = 1
        for i in range(1, len(asc_dates)):
            if (asc_dates[i] - asc_dates[i - 1]).days == 1:
                streak += 1
                max_streak = max(max_streak, streak)
            else:
                streak = 1
        longest_streak = max_streak

    return schemas.HabitStats(
        total_pages=total_pages,
        total_minutes=total_minutes,
        current_streak=current_streak,
        longest_streak=longest_streak,
        entries_this_month=entries_this_month,
        entries_this_week=entries_this_week,
    )


@router.get("", response_model=List[schemas.HabitEntryOut])
def list_entries(
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.HabitEntry).filter(models.HabitEntry.user_id == current_user.id)
    if year is not None:
        query = query.filter(models.HabitEntry.date >= date(year, month or 1, 1))
        if month is not None:
            if month == 12:
                query = query.filter(models.HabitEntry.date < date(year + 1, 1, 1))
            else:
                query = query.filter(models.HabitEntry.date < date(year, month + 1, 1))
        else:
            query = query.filter(models.HabitEntry.date < date(year + 1, 1, 1))

    return query.order_by(models.HabitEntry.date.desc()).all()


@router.post("", response_model=schemas.HabitEntryOut, status_code=201)
def create_entry(
    entry_in: schemas.HabitEntryCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if entry_in.book_id is not None:
        book = (
            db.query(models.Book)
            .filter(models.Book.id == entry_in.book_id, models.Book.user_id == current_user.id)
            .first()
        )
        if not book:
            raise HTTPException(status_code=404, detail="Book not found")
    entry = models.HabitEntry(**entry_in.model_dump(), user_id=current_user.id)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/{entry_id}", response_model=schemas.HabitEntryOut)
def update_entry(
    entry_id: int,
    entry_in: schemas.HabitEntryUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    entry = (
        db.query(models.HabitEntry)
        .filter(models.HabitEntry.id == entry_id, models.HabitEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    update_data = entry_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(entry, key, value)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=204)
def delete_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    entry = (
        db.query(models.HabitEntry)
        .filter(models.HabitEntry.id == entry_id, models.HabitEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(entry)
    db.commit()
