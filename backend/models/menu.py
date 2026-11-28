from datetime import datetime, timezone
from backend.extensions import db


class FoodCategory(db.Model):
    __tablename__ = 'food_categories'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurants.id', ondelete='CASCADE'), nullable=False)
    name = db.Column(db.String(80), nullable=False)
    sort_order = db.Column(db.Integer, nullable=False, default=0)

    __table_args__ = (
        db.UniqueConstraint('restaurant_id', 'name', name='uq_restaurant_food_category'),
    )

    restaurant = db.relationship('Restaurant', back_populates='food_categories')
    items = db.relationship('FoodItem', back_populates='food_category', cascade='all, delete-orphan')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'restaurant_id': self.restaurant_id,
            'name': self.name,
            'sort_order': self.sort_order,
        }


class FoodItem(db.Model):
    __tablename__ = 'food_items'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurants.id', ondelete='CASCADE'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('food_categories.id', ondelete='CASCADE'), nullable=False)
    name = db.Column(db.String(140), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price = db.Column(db.Float, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)
    is_veg = db.Column(db.Boolean, nullable=False, default=False)
    is_available = db.Column(db.Boolean, nullable=False, default=True)
    is_popular = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = db.relationship('Restaurant', back_populates='food_items')
    food_category = db.relationship('FoodCategory', back_populates='items')

    def to_dict(self, include_restaurant: bool = False) -> dict:
        data = {
            'id': self.id,
            'restaurant_id': self.restaurant_id,
            'category_id': self.category_id,
            'category_name': self.food_category.name if self.food_category else '',
            'name': self.name,
            'description': self.description or '',
            'price': round(float(self.price), 2),
            'image_url': self.image_url or '',
            'is_veg': bool(self.is_veg),
            'is_available': bool(self.is_available),
            'is_popular': bool(self.is_popular),
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
        if include_restaurant and self.restaurant:
            data['restaurant_name'] = self.restaurant.name
            data['restaurant_is_open'] = bool(self.restaurant.is_open)
            data['restaurant_delivery_time_min'] = self.restaurant.delivery_time_min
            data['restaurant_delivery_time_max'] = self.restaurant.delivery_time_max
            data['restaurant_delivery_fee'] = round(float(self.restaurant.delivery_fee), 2)
        return data
