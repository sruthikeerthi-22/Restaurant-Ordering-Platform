from datetime import datetime, timezone
from backend.extensions import db


class Address(db.Model):
    __tablename__ = 'addresses'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    label = db.Column(db.String(50), nullable=False, default='Home')
    street = db.Column(db.String(255), nullable=False)
    city = db.Column(db.String(80), nullable=False)
    state = db.Column(db.String(80), nullable=False)
    postal_code = db.Column(db.String(20), nullable=False)
    delivery_instructions = db.Column(db.String(255), nullable=True)
    is_default = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', back_populates='addresses')

    def formatted(self) -> str:
        base = f"{self.street}, {self.city}, {self.state} {self.postal_code}"
        if self.delivery_instructions:
            return f"{base} ({self.delivery_instructions})"
        return base

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'user_id': self.user_id,
            'label': self.label,
            'street': self.street,
            'city': self.city,
            'state': self.state,
            'postal_code': self.postal_code,
            'delivery_instructions': self.delivery_instructions or '',
            'is_default': bool(self.is_default),
            'formatted': self.formatted(),
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
