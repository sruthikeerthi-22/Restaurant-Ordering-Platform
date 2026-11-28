from datetime import datetime, timezone
from sqlalchemy import func
from backend.extensions import db


class RestaurantCategory(db.Model):
    __tablename__ = 'restaurant_categories'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    slug = db.Column(db.String(80), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=True)
    image_url = db.Column(db.String(500), nullable=True)

    restaurants = db.relationship('Restaurant', back_populates='category')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'name': self.name,
            'slug': self.slug,
            'description': self.description or '',
            'image_url': self.image_url or '',
        }


class Restaurant(db.Model):
    __tablename__ = 'restaurants'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('restaurant_categories.id'), nullable=False)
    name = db.Column(db.String(140), nullable=False)
    description = db.Column(db.Text, nullable=False)
    address = db.Column(db.String(255), nullable=False)
    city = db.Column(db.String(80), nullable=False)
    phone = db.Column(db.String(30), nullable=True)
    image_url = db.Column(db.String(500), nullable=True)
    banner_url = db.Column(db.String(500), nullable=True)
    delivery_time_min = db.Column(db.Integer, nullable=False, default=25)
    delivery_time_max = db.Column(db.Integer, nullable=False, default=40)
    delivery_fee = db.Column(db.Float, nullable=False, default=2.99)
    min_order_amount = db.Column(db.Float, nullable=False, default=10.00)
    price_tier = db.Column(db.String(5), nullable=False, default='$$')
    is_featured = db.Column(db.Boolean, nullable=False, default=False)
    is_open = db.Column(db.Boolean, nullable=False, default=True)
    approval_status = db.Column(db.String(20), nullable=False, default='pending')
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    owner = db.relationship('User', back_populates='restaurants')
    category = db.relationship('RestaurantCategory', back_populates='restaurants')
    food_categories = db.relationship('FoodCategory', back_populates='restaurant', cascade='all, delete-orphan', order_by='FoodCategory.sort_order')
    food_items = db.relationship('FoodItem', back_populates='restaurant', cascade='all, delete-orphan')
    orders = db.relationship('Order', back_populates='restaurant')
    reviews = db.relationship('Review', back_populates='restaurant', cascade='all, delete-orphan')

    def rating_stats(self) -> tuple[float, int]:
        from backend.models.review import Review
        res = db.session.query(
            func.coalesce(func.avg(Review.rating), 0.0),
            func.count(Review.id)
        ).filter(Review.restaurant_id == self.id).first()
        avg_val = round(float(res[0]), 1) if res and res[1] > 0 else 0.0
        count_val = int(res[1]) if res else 0
        return avg_val, count_val

    def to_dict(self, include_owner: bool = False) -> dict:
        avg_rating, review_count = self.rating_stats()
        data = {
            'id': self.id,
            'owner_id': self.owner_id,
            'category_id': self.category_id,
            'category_name': self.category.name if self.category else '',
            'category_slug': self.category.slug if self.category else '',
            'name': self.name,
            'description': self.description,
            'address': self.address,
            'city': self.city,
            'phone': self.phone or '',
            'image_url': self.image_url or '',
            'banner_url': self.banner_url or self.image_url or '',
            'delivery_time_min': self.delivery_time_min,
            'delivery_time_max': self.delivery_time_max,
            'delivery_fee': round(float(self.delivery_fee), 2),
            'min_order_amount': round(float(self.min_order_amount), 2),
            'price_tier': self.price_tier,
            'is_featured': bool(self.is_featured),
            'is_open': bool(self.is_open),
            'approval_status': self.approval_status,
            'is_active': bool(self.is_active),
            'rating': avg_rating,
            'review_count': review_count,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
        if include_owner and self.owner:
            data['owner_name'] = self.owner.name
            data['owner_email'] = self.owner.email
        return data
