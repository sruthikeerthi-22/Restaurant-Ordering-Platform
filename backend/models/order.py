from datetime import datetime, timezone
from backend.extensions import db


class Order(db.Model):
    __tablename__ = 'orders'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_number = db.Column(db.String(40), unique=True, nullable=False, index=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurants.id'), nullable=False)
    address_id = db.Column(db.Integer, db.ForeignKey('addresses.id', ondelete='SET NULL'), nullable=True)
    delivery_address_snapshot = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), nullable=False, default='Pending')
    subtotal = db.Column(db.Float, nullable=False)
    delivery_fee = db.Column(db.Float, nullable=False)
    tax_amount = db.Column(db.Float, nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    customer = db.relationship('User', back_populates='orders')
    restaurant = db.relationship('Restaurant', back_populates='orders')
    items = db.relationship('OrderItem', back_populates='order', cascade='all, delete-orphan')
    payment = db.relationship('Payment', back_populates='order', uselist=False, cascade='all, delete-orphan')
    review = db.relationship('Review', back_populates='order', uselist=False, cascade='all, delete-orphan')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'order_number': self.order_number,
            'customer_id': self.customer_id,
            'customer_name': self.customer.name if self.customer else '',
            'customer_phone': self.customer.phone or '' if self.customer else '',
            'customer_email': self.customer.email if self.customer else '',
            'restaurant_id': self.restaurant_id,
            'restaurant_name': self.restaurant.name if self.restaurant else '',
            'restaurant_image': self.restaurant.image_url or '' if self.restaurant else '',
            'address_id': self.address_id,
            'delivery_address': self.delivery_address_snapshot,
            'status': self.status,
            'subtotal': round(float(self.subtotal), 2),
            'delivery_fee': round(float(self.delivery_fee), 2),
            'tax_amount': round(float(self.tax_amount), 2),
            'total_amount': round(float(self.total_amount), 2),
            'notes': self.notes or '',
            'items': [item.to_dict() for item in self.items],
            'payment': self.payment.to_dict() if self.payment else None,
            'review': self.review.to_dict() if self.review else None,
            'has_review': self.review is not None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


class OrderItem(db.Model):
    __tablename__ = 'order_items'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id', ondelete='CASCADE'), nullable=False)
    food_item_id = db.Column(db.Integer, db.ForeignKey('food_items.id', ondelete='SET NULL'), nullable=True)
    item_name_snapshot = db.Column(db.String(140), nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    total_price = db.Column(db.Float, nullable=False)

    order = db.relationship('Order', back_populates='items')
    food_item = db.relationship('FoodItem')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'order_id': self.order_id,
            'food_item_id': self.food_item_id,
            'name': self.item_name_snapshot,
            'unit_price': round(float(self.unit_price), 2),
            'quantity': self.quantity,
            'total_price': round(float(self.total_price), 2),
            'image_url': self.food_item.image_url or '' if self.food_item else '',
        }
