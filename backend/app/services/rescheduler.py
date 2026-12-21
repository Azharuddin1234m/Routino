from .scheduler import build_schedule

def replan(tasks, events, schedule_date, current_time):
    # Completed work is never rescheduled. Existing fixed events are retained.
    remaining = [t for t in tasks if t.status != "completed"]
    start = current_time if current_time else "06:00"
    return build_schedule(remaining, events, schedule_date, start=start)
