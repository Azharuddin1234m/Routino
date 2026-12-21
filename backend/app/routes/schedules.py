
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date

from ..database import get_db
from ..models import Task, FixedEvent, TimeBlock
from ..schemas import EventCreate, ReplanRequest
from ..services.scheduler import build_schedule
from ..services.rescheduler import replan
from ..auth import get_current_user

router = APIRouter(tags=["Schedules"])


@router.post("/events")
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    event_data = payload.model_dump()
    event_data.pop("user_id", None)

    event = FixedEvent(
        **event_data,
        user_id=str(user.id)
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


@router.get("/events")
def list_events(
    event_date: str = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    query = db.query(FixedEvent).filter(
        FixedEvent.user_id == str(user.id)
    )

    if event_date:
        query = query.filter(FixedEvent.event_date == event_date)

    return query.all()


@router.post("/schedules/generate")
def generate_schedule(
    schedule_date: str = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    user_id = str(user.id)
    day = schedule_date or date.today().isoformat()

    tasks = db.query(Task).filter(
        Task.user_id == user_id,
        Task.status != "completed"
    ).all()

    events = db.query(FixedEvent).filter(
        FixedEvent.user_id == user_id,
        FixedEvent.event_date == day
    ).all()

    blocks = build_schedule(tasks, events, day)

    db.query(TimeBlock).filter(
        TimeBlock.user_id == user_id,
        TimeBlock.schedule_date == day
    ).delete(synchronize_session=False)

    for block in blocks:
        block_data = dict(block)
        block_data.pop("user_id", None)

        db.add(TimeBlock(
            schedule_date=day,
            user_id=user_id,
            **block_data
        ))

    db.commit()

    return {"date": day, "blocks": blocks}


@router.get("/schedules/today")
def today_schedule(
    schedule_date: str = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    day = schedule_date or date.today().isoformat()

    return (
        db.query(TimeBlock)
        .filter(
            TimeBlock.user_id == str(user.id),
            TimeBlock.schedule_date == day
        )
        .order_by(TimeBlock.start_time)
        .all()
    )


@router.post("/schedules/replan")
def replan_schedule(
    payload: ReplanRequest,
    schedule_date: str = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    user_id = str(user.id)
    day = schedule_date or date.today().isoformat()

    tasks = db.query(Task).filter(
        Task.user_id == user_id,
        Task.status != "completed"
    ).all()

    events = db.query(FixedEvent).filter(
        FixedEvent.user_id == user_id,
        FixedEvent.event_date == day
    ).all()

    blocks = replan(tasks, events, day, payload.current_time)

    db.query(TimeBlock).filter(
        TimeBlock.user_id == user_id,
        TimeBlock.schedule_date == day
    ).delete(synchronize_session=False)

    for block in blocks:
        block_data = dict(block)
        block_data.pop("user_id", None)

        db.add(TimeBlock(
            schedule_date=day,
            user_id=user_id,
            **block_data
        ))

    db.commit()

    return {
        "success": True,
        "date": day,
        "reason": payload.reason,
        "blocks": blocks
    }


@router.patch("/blocks/{block_id}/status")
def update_block(
    block_id: int,
    status: str,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    user_id = str(user.id)

    block = db.query(TimeBlock).filter(
        TimeBlock.id == block_id,
        TimeBlock.user_id == user_id
    ).first()

    if not block:
        raise HTTPException(404, "Block not found")

    block.status = status

    if block.task_id and status == "completed":
        task = db.query(Task).filter(
            Task.id == block.task_id,
            Task.user_id == user_id
        ).first()

        if task:
            task.status = "completed"

    db.commit()

    return {"success": True}
