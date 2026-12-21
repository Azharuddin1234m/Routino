from datetime import datetime, timedelta

def to_minutes(value):
    h, m = map(int, value.split(":"))
    return h * 60 + m

def to_hhmm(value):
    return f"{value // 60:02d}:{value % 60:02d}"

def overlaps(start, end, ranges):
    return any(start < b and end > a for a, b in ranges)

def build_schedule(tasks, events, schedule_date, start="06:00", finish="22:00"):
    busy = []
    for event in events:
        busy.append((to_minutes(event.start_time), to_minutes(event.end_time)))
    busy.sort()
    cursor = to_minutes(start)
    finish_min = to_minutes(finish)
    blocks = []

    # Preserve events as fixed blocks
    for event in events:
        blocks.append({
            "task_id": None, "title": event.title,
            "start_time": event.start_time, "end_time": event.end_time,
            "block_type": "event", "status": "scheduled"
        })

    weights = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
    pending = sorted(
        [t for t in tasks if t.status != "completed"],
        key=lambda t: (weights.get(t.priority, 2), -(t.duration_minutes or 30)),
        reverse=True
    )

    for task in pending:
        remaining = max(5, task.duration_minutes or 30)
        while remaining > 0 and cursor < finish_min:
            # Skip any fixed event that overlaps the cursor
            current_event = next((r for r in busy if r[0] <= cursor < r[1]), None)
            if current_event:
                cursor = current_event[1]
                continue
            next_event = min((a for a, b in busy if a > cursor), default=finish_min)
            available = min(next_event, finish_min) - cursor
            if available <= 0:
                cursor += 5
                continue
            chunk = min(remaining, available, 90)
            # Keep a 10-minute transition break after task blocks.
            blocks.append({
                "task_id": task.id, "title": task.title,
                "start_time": to_hhmm(cursor),
                "end_time": to_hhmm(cursor + chunk),
                "block_type": "task", "status": "scheduled"
            })
            cursor += chunk
            remaining -= chunk
            if remaining > 0:
                cursor += 10
        cursor += 10

    return sorted(blocks, key=lambda b: to_minutes(b["start_time"]))
