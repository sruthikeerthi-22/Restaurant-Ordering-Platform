import os
import uuid
from datetime import datetime, timedelta, timezone
from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy import func
from werkzeug.utils import secure_filename
from backend.extensions import db
from backend.models.activity import ActivityLog
from backend.models.menu import FoodCategory, FoodItem
from backend.models.order import Order, OrderItem
from backend.models.restaurant import Restaurant, RestaurantCategory
from backend.utils.activity_logger import log_activity
from backend.utils.auth_helpers import roles_required
from backend.utils.validators import VALID_ORDER_TRANSITIONS, allowed_file, validate_required_fields

owner_bp = Blueprint('owner', __name__, url_prefix='/api/owner')


def _get_owner_restaurant() -> Restaurant | None:
    return Restaurant.query.filter_by(owner_id=g.current_user.id).first()


@owner_bp.get('/restaurant')
@roles_required('owner')
def get_my_restaurant():
    rest = _get_owner_restaurant()
    return jsonify({'restaurant': rest.to_dict() if rest else None}), 200


@owner_bp.post('/restaurant')
@roles_required('owner')
def register_restaurant():
    if _get_owner_restaurant():
        return jsonify({'error': 'You already have a registered restaurant'}), 409

    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['name', 'category_id', 'description', 'address', 'city'])
    if err:
        return jsonify({'error': err}), 400

    category = RestaurantCategory.query.get(data['category_id'])
    if not category:
        return jsonify({'error': 'Invalid cuisine category selected'}), 400

    delivery_min = int(data.get('delivery_time_min') or 25)
    delivery_max = int(data.get('delivery_time_max') or 40)
    if delivery_min <= 0 or delivery_max < delivery_min:
        return jsonify({'error': 'Invalid delivery time range'}), 400

    delivery_fee = float(data.get('delivery_fee') if data.get('delivery_fee') is not None else 2.99)
    min_order = float(data.get('min_order_amount') if data.get('min_order_amount') is not None else 10.0)
    price_tier = data.get('price_tier', '$$')
    if price_tier not in ('$', '$$', '$$$'):
        price_tier = '$$'

    rest = Restaurant(
        owner_id=g.current_user.id,
        category_id=category.id,
        name=data['name'].strip(),
        description=data['description'].strip(),
        address=data['address'].strip(),
        city=data['city'].strip(),
        phone=(data.get('phone') or g.current_user.phone or '').strip(),
        image_url=(data.get('image_url') or category.image_url or '/images/hero_feast.jpg').strip(),
        banner_url=(data.get('banner_url') or data.get('image_url') or category.image_url or '/images/hero_feast.jpg').strip(),
        delivery_time_min=delivery_min,
        delivery_time_max=delivery_max,
        delivery_fee=max(0.0, delivery_fee),
        min_order_amount=max(0.0, min_order),
        price_tier=price_tier,
        is_open=True,
        approval_status='pending',
        is_active=True,
    )
    db.session.add(rest)
    db.session.flush()

    # Seed starter menu categories so the owner can immediately add dishes
    for idx, cat_name in enumerate(['Starters', 'Main Course', 'Beverages']):
        db.session.add(FoodCategory(restaurant_id=rest.id, name=cat_name, sort_order=idx))

    log_activity(
        actor_id=g.current_user.id,
        actor_role='owner',
        action='restaurant_registered',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'{g.current_user.name} registered restaurant "{rest.name}" (pending approval)',
    )
    db.session.commit()

    return jsonify({'message': 'Restaurant registered and submitted for admin approval', 'restaurant': rest.to_dict()}), 201


@owner_bp.put('/restaurant')
@roles_required('owner')
def update_restaurant():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404

    data = request.get_json(silent=True) or {}

    for field in ('name', 'description', 'address', 'city', 'phone', 'image_url', 'banner_url'):
        if field in data and data[field] is not None:
            val = str(data[field]).strip()
            if field in ('name', 'description', 'address', 'city') and not val:
                return jsonify({'error': f'Field "{field}" cannot be empty'}), 400
            setattr(rest, field, val)

    if 'category_id' in data:
        cat = RestaurantCategory.query.get(data['category_id'])
        if not cat:
            return jsonify({'error': 'Invalid cuisine category'}), 400
        rest.category_id = cat.id

    if 'delivery_time_min' in data:
        rest.delivery_time_min = max(5, int(data['delivery_time_min']))
    if 'delivery_time_max' in data:
        rest.delivery_time_max = max(rest.delivery_time_min, int(data['delivery_time_max']))
    if 'delivery_fee' in data:
        rest.delivery_fee = max(0.0, float(data['delivery_fee']))
    if 'min_order_amount' in data:
        rest.min_order_amount = max(0.0, float(data['min_order_amount']))
    if 'price_tier' in data and data['price_tier'] in ('$', '$$', '$$$'):
        rest.price_tier = data['price_tier']
    if 'is_open' in data:
        rest.is_open = bool(data['is_open'])

    log_activity(
        actor_id=g.current_user.id,
        actor_role='owner',
        action='restaurant_updated',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Updated profile settings for "{rest.name}"',
    )
    db.session.commit()
    return jsonify({'message': 'Restaurant profile updated', 'restaurant': rest.to_dict()}), 200


@owner_bp.get('/dashboard')
@roles_required('owner')
def owner_dashboard():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'restaurant': None, 'stats': None}), 200

    orders = Order.query.filter_by(restaurant_id=rest.id).order_by(Order.created_at.desc()).all()

    total_orders = len(orders)
    pending_orders = sum(1 for o in orders if o.status == 'Pending')
    active_orders = sum(1 for o in orders if o.status in ('Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery'))
    completed_orders = sum(1 for o in orders if o.status == 'Delivered')
    cancelled_orders = sum(1 for o in orders if o.status == 'Cancelled')
    total_sales = round(sum(float(o.total_amount) for o in orders if o.status != 'Cancelled'), 2)

    # 7-day sales chart data
    today = datetime.now(timezone.utc).date()
    daily_map = {}
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        daily_map[d.isoformat()] = {'date': d.strftime('%b %d'), 'sales': 0.0, 'orders': 0}

    for o in orders:
        if o.created_at:
            d_key = o.created_at.date().isoformat()
            if d_key in daily_map:
                daily_map[d_key]['orders'] += 1
                if o.status != 'Cancelled':
                    daily_map[d_key]['sales'] = round(daily_map[d_key]['sales'] + float(o.total_amount), 2)

    sales_chart = list(daily_map.values())

    # Top selling items
    top_items_rows = (
        db.session.query(
            OrderItem.item_name_snapshot,
            func.sum(OrderItem.quantity).label('qty'),
            func.sum(OrderItem.total_price).label('revenue'),
        )
        .join(Order, OrderItem.order_id == Order.id)
        .filter(Order.restaurant_id == rest.id, Order.status != 'Cancelled')
        .group_by(OrderItem.item_name_snapshot)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(5)
        .all()
    )
    top_items = [
        {'name': row[0], 'quantity': int(row[1]), 'revenue': round(float(row[2]), 2)}
        for row in top_items_rows
    ]

    recent_logs = (
        ActivityLog.query
        .filter(
            ((ActivityLog.entity_type == 'restaurant') & (ActivityLog.entity_id == rest.id))
            | (ActivityLog.actor_id == g.current_user.id)
        )
        .order_by(ActivityLog.created_at.desc())
        .limit(10)
        .all()
    )

    avg_rating, review_count = rest.rating_stats()
    menu_count = FoodItem.query.filter_by(restaurant_id=rest.id).count()

    return jsonify({
        'restaurant': rest.to_dict(),
        'stats': {
            'total_orders': total_orders,
            'pending_orders': pending_orders,
            'active_orders': active_orders,
            'completed_orders': completed_orders,
            'cancelled_orders': cancelled_orders,
            'total_sales': total_sales,
            'avg_rating': avg_rating,
            'review_count': review_count,
            'menu_count': menu_count,
        },
        'sales_chart': sales_chart,
        'top_items': top_items,
        'recent_orders': [o.to_dict() for o in orders[:5]],
        'recent_activity': [log.to_dict() for log in recent_logs],
    }), 200


# --- Food Categories CRUD ---
@owner_bp.get('/food-categories')
@roles_required('owner')
def list_food_categories():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    cats = (
        FoodCategory.query
        .filter_by(restaurant_id=rest.id)
        .order_by(FoodCategory.sort_order.asc(), FoodCategory.id.asc())
        .all()
    )
    return jsonify({'categories': [c.to_dict() for c in cats]}), 200


@owner_bp.post('/food-categories')
@roles_required('owner')
def create_food_category():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404

    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['name'])
    if err:
        return jsonify({'error': err}), 400

    name = data['name'].strip()
    if FoodCategory.query.filter_by(restaurant_id=rest.id, name=name).first():
        return jsonify({'error': 'A category with this name already exists'}), 409

    max_order = db.session.query(func.coalesce(func.max(FoodCategory.sort_order), -1)).filter_by(restaurant_id=rest.id).scalar()
    cat = FoodCategory(restaurant_id=rest.id, name=name, sort_order=int(max_order) + 1)
    db.session.add(cat)
    db.session.commit()
    return jsonify({'message': 'Category created', 'category': cat.to_dict()}), 201


@owner_bp.put('/food-categories/<int:cat_id>')
@roles_required('owner')
def update_food_category(cat_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    cat = FoodCategory.query.filter_by(id=cat_id, restaurant_id=rest.id).first()
    if not cat:
        return jsonify({'error': 'Category not found'}), 404

    data = request.get_json(silent=True) or {}
    if data.get('name'):
        new_name = data['name'].strip()
        dup = FoodCategory.query.filter(
            FoodCategory.restaurant_id == rest.id,
            FoodCategory.name == new_name,
            FoodCategory.id != cat.id,
        ).first()
        if dup:
            return jsonify({'error': 'Another category already has this name'}), 409
        cat.name = new_name
    if 'sort_order' in data:
        cat.sort_order = int(data['sort_order'])

    db.session.commit()
    return jsonify({'message': 'Category updated', 'category': cat.to_dict()}), 200


@owner_bp.delete('/food-categories/<int:cat_id>')
@roles_required('owner')
def delete_food_category(cat_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    cat = FoodCategory.query.filter_by(id=cat_id, restaurant_id=rest.id).first()
    if not cat:
        return jsonify({'error': 'Category not found'}), 404
    if FoodItem.query.filter_by(category_id=cat.id).count() > 0:
        return jsonify({'error': 'Move or delete food items in this category before deleting it'}), 400

    db.session.delete(cat)
    db.session.commit()
    return jsonify({'message': 'Category deleted'}), 200


# --- Food Items CRUD ---
@owner_bp.get('/menu')
@roles_required('owner')
def list_menu_items():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    items = FoodItem.query.filter_by(restaurant_id=rest.id).order_by(FoodItem.id.desc()).all()
    cats = FoodCategory.query.filter_by(restaurant_id=rest.id).order_by(FoodCategory.sort_order.asc()).all()
    return jsonify({
        'items': [i.to_dict() for i in items],
        'categories': [c.to_dict() for c in cats],
    }), 200


@owner_bp.post('/menu')
@roles_required('owner')
def create_food_item():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404

    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['name', 'price', 'category_id'])
    if err:
        return jsonify({'error': err}), 400

    cat = FoodCategory.query.filter_by(id=data['category_id'], restaurant_id=rest.id).first()
    if not cat:
        return jsonify({'error': 'Invalid food category'}), 400

    try:
        price = round(float(data['price']), 2)
    except (ValueError, TypeError):
        return jsonify({'error': 'Price must be a valid number'}), 400
    if price <= 0:
        return jsonify({'error': 'Price must be greater than 0'}), 400

    item = FoodItem(
        restaurant_id=rest.id,
        category_id=cat.id,
        name=data['name'].strip(),
        description=(data.get('description') or '').strip(),
        price=price,
        image_url=(data.get('image_url') or rest.image_url or '/images/hero_feast.jpg').strip(),
        is_veg=bool(data.get('is_veg', False)),
        is_available=bool(data.get('is_available', True)),
        is_popular=bool(data.get('is_popular', False)),
    )
    db.session.add(item)
    db.session.flush()

    log_activity(
        actor_id=g.current_user.id,
        actor_role='owner',
        action='menu_item_added',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Added dish "{item.name}" (${price:.2f}) to {rest.name}',
    )
    db.session.commit()
    return jsonify({'message': 'Food item added', 'item': item.to_dict()}), 201


@owner_bp.put('/menu/<int:item_id>')
@roles_required('owner')
def update_food_item(item_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    item = FoodItem.query.filter_by(id=item_id, restaurant_id=rest.id).first()
    if not item:
        return jsonify({'error': 'Food item not found'}), 404

    data = request.get_json(silent=True) or {}
    if 'name' in data:
        name = (data['name'] or '').strip()
        if not name:
            return jsonify({'error': 'Food item name cannot be empty'}), 400
        item.name = name
    if 'description' in data:
        item.description = (data['description'] or '').strip()
    if 'price' in data:
        try:
            price = round(float(data['price']), 2)
        except (ValueError, TypeError):
            return jsonify({'error': 'Invalid price value'}), 400
        if price <= 0:
            return jsonify({'error': 'Price must be greater than 0'}), 400
        item.price = price
    if 'category_id' in data:
        cat = FoodCategory.query.filter_by(id=data['category_id'], restaurant_id=rest.id).first()
        if not cat:
            return jsonify({'error': 'Invalid food category'}), 400
        item.category_id = cat.id
    if 'image_url' in data and data['image_url']:
        item.image_url = data['image_url'].strip()
    if 'is_veg' in data:
        item.is_veg = bool(data['is_veg'])
    if 'is_available' in data:
        item.is_available = bool(data['is_available'])
    if 'is_popular' in data:
        item.is_popular = bool(data['is_popular'])

    db.session.commit()
    return jsonify({'message': 'Food item updated', 'item': item.to_dict()}), 200


@owner_bp.patch('/menu/<int:item_id>/availability')
@roles_required('owner')
def toggle_food_availability(item_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    item = FoodItem.query.filter_by(id=item_id, restaurant_id=rest.id).first()
    if not item:
        return jsonify({'error': 'Food item not found'}), 404

    data = request.get_json(silent=True) or {}
    if 'is_available' in data:
        item.is_available = bool(data['is_available'])
    else:
        item.is_available = not item.is_available

    db.session.commit()
    return jsonify({'message': 'Availability updated', 'item': item.to_dict()}), 200


@owner_bp.delete('/menu/<int:item_id>')
@roles_required('owner')
def delete_food_item(item_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404
    item = FoodItem.query.filter_by(id=item_id, restaurant_id=rest.id).first()
    if not item:
        return jsonify({'error': 'Food item not found'}), 404

    item_name = item.name
    db.session.delete(item)
    log_activity(
        actor_id=g.current_user.id,
        actor_role='owner',
        action='menu_item_deleted',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Removed dish "{item_name}" from {rest.name}',
    )
    db.session.commit()
    return jsonify({'message': 'Food item deleted'}), 200


# --- Image Upload ---
@owner_bp.post('/upload-image')
@roles_required('owner')
def upload_image():
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400

    file = request.files['image']
    if not file or not file.filename:
        return jsonify({'error': 'No image selected'}), 400

    allowed = current_app.config['ALLOWED_EXTENSIONS']
    if not allowed_file(file.filename, allowed):
        return jsonify({'error': f'Unsupported file type. Allowed: {", ".join(sorted(allowed))}'}), 400

    upload_dir = current_app.config['UPLOAD_FOLDER']
    os.makedirs(upload_dir, exist_ok=True)

    ext = secure_filename(file.filename).rsplit('.', 1)[1].lower()
    filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(upload_dir, filename)
    file.save(filepath)

    return jsonify({
        'message': 'Image uploaded successfully',
        'image_url': f'/api/uploads/{filename}',
    }), 201


# --- Order Management ---
@owner_bp.get('/orders')
@roles_required('owner')
def list_owner_orders():
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'orders': []}), 200

    status_filter = (request.args.get('status') or '').strip()
    query = Order.query.filter_by(restaurant_id=rest.id)
    if status_filter and status_filter != 'All':
        query = query.filter(Order.status == status_filter)

    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({'orders': [o.to_dict() for o in orders]}), 200


@owner_bp.patch('/orders/<int:order_id>/status')
@roles_required('owner')
def update_owner_order_status(order_id: int):
    rest = _get_owner_restaurant()
    if not rest:
        return jsonify({'error': 'Register a restaurant first'}), 404

    order = Order.query.filter_by(id=order_id, restaurant_id=rest.id).first()
    if not order:
        return jsonify({'error': 'Order not found'}), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    if not new_status:
        return jsonify({'error': 'New status is required'}), 400

    allowed_next = VALID_ORDER_TRANSITIONS.get(order.status, [])
    if new_status not in allowed_next:
        return jsonify({
            'error': f'Cannot transition order from "{order.status}" to "{new_status}". Allowed: {allowed_next}'
        }), 400

    old_status = order.status
    order.status = new_status
    order.updated_at = datetime.now(timezone.utc)

    if new_status == 'Delivered' and order.payment and order.payment.payment_status == 'pending':
        order.payment.payment_status = 'paid'
    elif new_status == 'Cancelled' and order.payment and order.payment.payment_status == 'paid':
        order.payment.payment_status = 'refunded'

    log_activity(
        actor_id=g.current_user.id,
        actor_role='owner',
        action='order_status_updated',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Order {order.order_number} moved from {old_status} to {new_status}',
    )
    db.session.commit()

    return jsonify({'message': f'Order status updated to {new_status}', 'order': order.to_dict()}), 200
