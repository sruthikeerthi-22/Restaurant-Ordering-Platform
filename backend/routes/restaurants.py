from flask import Blueprint, jsonify, request
from sqlalchemy import func, or_
from backend.extensions import db
from backend.models.restaurant import Restaurant, RestaurantCategory
from backend.models.menu import FoodCategory, FoodItem
from backend.models.review import Review
from backend.models.order import Order

restaurants_bp = Blueprint('restaurants', __name__, url_prefix='/api')


@restaurants_bp.get('/categories')
def list_categories():
    categories = RestaurantCategory.query.order_by(RestaurantCategory.name.asc()).all()
    results = []
    for cat in categories:
        count = Restaurant.query.filter_by(
            category_id=cat.id,
            approval_status='approved',
            is_active=True,
        ).count()
        item = cat.to_dict()
        item['restaurant_count'] = count
        results.append(item)
    return jsonify({'categories': results}), 200


@restaurants_bp.get('/platform/highlights')
def platform_highlights():
    total_restaurants = Restaurant.query.filter_by(approval_status='approved', is_active=True).count()
    total_dishes = (
        db.session.query(FoodItem)
        .join(Restaurant, FoodItem.restaurant_id == Restaurant.id)
        .filter(
            Restaurant.approval_status == 'approved',
            Restaurant.is_active == True,
            FoodItem.is_available == True,
        )
        .count()
    )
    avg_rating_row = db.session.query(func.coalesce(func.avg(Review.rating), 0.0)).first()
    avg_rating = round(float(avg_rating_row[0]), 1) if avg_rating_row else 0.0
    delivered_orders = Order.query.filter_by(status='Delivered').count()

    return jsonify({
        'highlights': {
            'total_restaurants': total_restaurants,
            'total_dishes': total_dishes,
            'average_rating': avg_rating,
            'delivered_orders': delivered_orders,
        }
    }), 200


@restaurants_bp.get('/restaurants')
def list_restaurants():
    search = (request.args.get('search') or '').strip()
    category_param = (request.args.get('category') or '').strip()
    price_tier = (request.args.get('price_tier') or '').strip()
    min_rating = request.args.get('min_rating', type=float)
    open_only = request.args.get('open_only', '').lower() in ('true', '1', 'yes')
    veg_only = request.args.get('veg_only', '').lower() in ('true', '1', 'yes')
    featured_only = request.args.get('featured', '').lower() in ('true', '1', 'yes')
    sort_by = (request.args.get('sort') or 'featured').strip()

    query = Restaurant.query.filter(
        Restaurant.approval_status == 'approved',
        Restaurant.is_active == True,
    )

    if category_param:
        if category_param.isdigit():
            query = query.filter(Restaurant.category_id == int(category_param))
        else:
            query = query.join(RestaurantCategory).filter(RestaurantCategory.slug == category_param)

    if price_tier in ('$', '$$', '$$$'):
        query = query.filter(Restaurant.price_tier == price_tier)

    if open_only:
        query = query.filter(Restaurant.is_open == True)

    if featured_only:
        query = query.filter(Restaurant.is_featured == True)

    if search:
        like_term = f'%{search}%'
        matching_item_rest_ids = (
            db.session.query(FoodItem.restaurant_id)
            .filter(
                FoodItem.is_available == True,
                or_(FoodItem.name.ilike(like_term), FoodItem.description.ilike(like_term)),
            )
            .distinct()
        )
        matching_cat_ids = (
            db.session.query(RestaurantCategory.id)
            .filter(RestaurantCategory.name.ilike(like_term))
        )
        query = query.filter(
            or_(
                Restaurant.name.ilike(like_term),
                Restaurant.description.ilike(like_term),
                Restaurant.city.ilike(like_term),
                Restaurant.category_id.in_(matching_cat_ids),
                Restaurant.id.in_(matching_item_rest_ids),
            )
        )

    if veg_only:
        veg_rest_ids = (
            db.session.query(FoodItem.restaurant_id)
            .filter(FoodItem.is_veg == True, FoodItem.is_available == True)
            .distinct()
        )
        query = query.filter(Restaurant.id.in_(veg_rest_ids))

    restaurants = query.all()
    items = [r.to_dict() for r in restaurants]

    if min_rating is not None:
        items = [r for r in items if r['rating'] >= min_rating]

    price_rank = {'$': 1, '$$': 2, '$$$': 3}
    if sort_by == 'rating':
        items.sort(key=lambda r: (r['rating'], r['review_count']), reverse=True)
    elif sort_by == 'delivery_time':
        items.sort(key=lambda r: (r['delivery_time_min'], r['delivery_fee']))
    elif sort_by == 'price_asc':
        items.sort(key=lambda r: (price_rank.get(r['price_tier'], 2), r['delivery_fee']))
    elif sort_by == 'price_desc':
        items.sort(key=lambda r: (price_rank.get(r['price_tier'], 2), r['rating']), reverse=True)
    else:
        items.sort(key=lambda r: (r['is_featured'], r['rating'], r['review_count']), reverse=True)

    return jsonify({'restaurants': items, 'total': len(items)}), 200


@restaurants_bp.get('/restaurants/<int:restaurant_id>')
def get_restaurant_detail(restaurant_id: int):
    restaurant = Restaurant.query.filter_by(
        id=restaurant_id,
        approval_status='approved',
        is_active=True,
    ).first()
    if not restaurant:
        return jsonify({'error': 'Restaurant not found'}), 404

    categories = (
        FoodCategory.query
        .filter_by(restaurant_id=restaurant.id)
        .order_by(FoodCategory.sort_order.asc(), FoodCategory.id.asc())
        .all()
    )
    food_items = (
        FoodItem.query
        .filter_by(restaurant_id=restaurant.id)
        .order_by(FoodItem.is_popular.desc(), FoodItem.id.asc())
        .all()
    )
    reviews = (
        Review.query
        .filter_by(restaurant_id=restaurant.id)
        .order_by(Review.created_at.desc())
        .all()
    )

    return jsonify({
        'restaurant': restaurant.to_dict(),
        'food_categories': [c.to_dict() for c in categories],
        'food_items': [item.to_dict() for item in food_items],
        'reviews': [rev.to_dict() for rev in reviews],
    }), 200


@restaurants_bp.get('/popular-items')
def popular_food_items():
    search = (request.args.get('search') or '').strip()
    limit = request.args.get('limit', default=12, type=int)

    query = (
        FoodItem.query
        .join(Restaurant, FoodItem.restaurant_id == Restaurant.id)
        .filter(
            Restaurant.approval_status == 'approved',
            Restaurant.is_active == True,
            FoodItem.is_available == True,
        )
    )

    if search:
        like_term = f'%{search}%'
        query = query.filter(
            or_(
                FoodItem.name.ilike(like_term),
                FoodItem.description.ilike(like_term),
            )
        )
    else:
        query = query.filter(FoodItem.is_popular == True)

    items = query.order_by(FoodItem.is_popular.desc(), FoodItem.id.asc()).limit(limit).all()
    return jsonify({'items': [item.to_dict(include_restaurant=True) for item in items]}), 200
