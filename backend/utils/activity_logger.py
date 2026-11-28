from backend.extensions import db
from backend.models.activity import ActivityLog


def log_activity(
    actor_id: int | None,
    actor_role: str | None,
    action: str,
    entity_type: str,
    entity_id: int | None = None,
    details: str = '',
) -> None:
    """Record a platform activity event in the database."""
    entry = ActivityLog(
        actor_id=actor_id,
        actor_role=actor_role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.session.add(entry)
