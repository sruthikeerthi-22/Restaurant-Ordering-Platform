from backend.routes.auth import auth_bp
from backend.routes.restaurants import restaurants_bp
from backend.routes.customer import customer_bp
from backend.routes.orders import orders_bp
from backend.routes.owner import owner_bp
from backend.routes.admin import admin_bp

ALL_BLUEPRINTS = [
    auth_bp,
    restaurants_bp,
    customer_bp,
    orders_bp,
    owner_bp,
    admin_bp,
]
