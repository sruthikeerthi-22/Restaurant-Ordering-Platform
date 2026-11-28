from datetime import datetime, timezone
from backend.extensions import db


class Payment(db.Model):
    __tablename__ = 'payments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id', ondelete='CASCADE'), unique=True, nullable=False)
    payment_method = db.Column(db.String(30), nullable=False)  # 'cod' or 'demo_online'
    payment_status = db.Column(db.String(30), nullable=False, default='pending')  # 'pending', 'paid', 'failed', 'refunded'
    transaction_ref = db.Column(db.String(80), nullable=True)
    amount = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    order = db.relationship('Order', back_populates='payment')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'order_id': self.order_id,
            'payment_method': self.payment_method,
            'payment_status': self.payment_status,
            'transaction_ref': self.transaction_ref or '',
            'amount': round(float(self.amount), 2),
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
