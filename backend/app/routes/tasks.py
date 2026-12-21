
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Task
from ..schemas import TaskCreate, TaskUpdate, ParseRequest
from ..services.ai_parser import parse_tasks
from ..auth import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("")
def list_tasks(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    return (
        db.query(Task)
        .filter(Task.user_id == str(user.id))
        .order_by(Task.id.desc())
        .all()
    )


@router.post("")
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    task_data = payload.model_dump()
    task_data.pop("user_id", None)

    task = Task(
        **task_data,
        user_id=str(user.id)
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}")
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    task = (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.user_id == str(user.id)
        )
        .first()
    )

    if not task:
        raise HTTPException(404, "Task not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        if key != "user_id":
            setattr(task, key, value)

    db.commit()
    db.refresh(task)

    return task


@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    task = (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.user_id == str(user.id)
        )
        .first()
    )

    if not task:
        raise HTTPException(404, "Task not found")

    db.delete(task)
    db.commit()

    return {"success": True}


@router.post("/parse")
def parse_task_text(
    payload: ParseRequest,
    user=Depends(get_current_user)
):
    return parse_tasks(payload.text)
