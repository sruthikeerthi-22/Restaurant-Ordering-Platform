from datetime import datetime, timedelta, timezone
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, or_
from backend.extensions import db
from backend.models.activity import ActivityLog
from backend.models.order import Order
from backend.models.restaurant import Restaurant
from backend.models.user import User
from backend.utils.activity_logger import log_activity
from backend.utils.auth_helpers import roles_required
from backend.utils.validators import ORDER_STATUSES

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


@admin_bp.get('/dashboard')
@roles_required('admin')
def admin_dashboard():
    total_users = User.query.count()
    total_customers = User.query.filter_by(role='customer').count()
    total_owners = User.query.filter_by(role='owner').count()
    total_restaurants = Restaurant.query.count()
    pending_approvals = Restaurant.query.filter_by(approval_status='pending').count()
    approved_restaurants = Restaurant.query.filter_by(approval_status='approved').count()

    orders = Order.query.order_by(Order.created_at.desc()).all()
    total_orders = len(orders)
    delivered_orders = sum(1 for o in orders if o.status == 'Delivered')
    total_revenue = round(sum(float(o.total_amount) for o in orders if o.status != 'Cancelled'), 2)

    # 7-day platform revenue trend
    today = datetime.now(timezone.utc).date()
    daily_map = {}
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        daily_map[d.isoformat()] = {'date': d.strftime('%b %d'), 'revenue': 0.0, 'orders': 0}

    status_counts = {s: 0 for s in ORDER_STATUSES}
    for o in orders:
        status_counts[o.status] = status_counts.get(o.status, 0) + 1
        if o.created_at:
            d_key = o.created_at.date().isoformat()
            if d_key in daily_map:
                daily_map[d_key]['orders'] += 1
                if o.status != 'Cancelled':
                    daily_map[d_key]['revenue'] = round(daily_map[d_key]['revenue'] + float(o.total_amount), 2)

    top_rest_rows = (
        db.session.query(
            Restaurant.name,
            func.count(Order.id).label('order_count'),
            func.coalesce(func.sum(Order.total_amount), 0.0).label('revenue'),
        )
        .join(Order, Order.restaurant_id == Restaurant.id)
        .filter(Order.status != 'Cancelled')
        .group_by(Restaurant.id, Restaurant.name)
        .order_by(func.sum(Order.total_amount).desc())
        .limit(5)
        .all()
    )
    top_restaurants = [
        {'name': row[0], 'orders': int(row[1]), 'revenue': round(float(row[2]), 2)}
        for row in top_rest_rows
    ]

    recent_activity = ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(15).all()

    return jsonify({
        'stats': {
            'total_users': total_users,
            'total_customers': total_customers,
            'total_owners': total_owners,
            'total_restaurants': total_restaurants,
            'pending_approvals': pending_approvals,
            'approved_restaurants': approved_restaurants,
            'total_orders': total_orders,
            'delivered_orders': delivered_orders,
            'total_revenue': total_revenue,
        },
        'revenue_chart': list(daily_map.values()),
        'status_breakdown': [{'status': k, 'count': v} for k, v in status_counts.items() if v > 0],
        'top_restaurants': top_restaurants,
        'recent_activity': [a.to_dict() for a in recent_activity],
    }), 200


@admin_bp.get('/users')
@roles_required('admin')
def list_users():
    search = (request.args.get('search') or '').strip()
    role = (request.args.get('role') or '').strip()

    query = User.query
    if role and role != 'all':
        query = query.filter(User.role == role)
    if search:
        like_term = f'%{search}%'
        query = query.filter(or_(User.name.ilike(like_term), User.email.ilike(like_term)))

    users = query.order_by(User.created_at.desc()).all()
    results = []
    for u in users:
        d = u.to_dict()
        d['orders_count'] = Order.query.filter_by(customer_id=u.id).count()
        results.append(d)
    return jsonify({'users': results}), 200


@admin_bp.patch('/users/<int:user_id>/toggle-active')
@roles_required('admin')
def toggle_user_active(user_id: int):
    if user_id == g.current_user.id:
        return jsonify({'error': 'You cannot deactivate your own admin account'}), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    user.is_active = not user.is_active
    state_label = 'activated' if user.is_active else 'deactivated'

    log_activity(
        actor_id=g.current_user.id,
        actor_role='admin',
        action=f'user_{state_label}',
        entity_type='user',
        entity_id=user.id,
        details=f'Admin {state_label} account {user.email} ({user.role})',
    )
    db.session.commit()
    return jsonify({'message': f'User {state_label}', 'user': user.to_dict()}), 200


@admin_bp.get('/restaurants')
@roles_required('admin')
def list_all_restaurants():
    status_filter = (request.args.get('approval_status') or '').strip()
    search = (request.args.get('search') or '').strip()

    query = Restaurant.query
    if status_filter and status_filter != 'all':
        query = query.filter(Restaurant.approval_status == status_filter)
    if search:
        like_term = f'%{search}%'
        query = query.filter(or_(Restaurant.name.ilike(like_term), Restaurant.city.ilike(like_term)))

    restaurants = query.order_by(Restaurant.created_at.desc()).all()
    results = []
    for r in restaurants:
        d = r.to_dict(include_owner=True)
        rest_orders = Order.query.filter_by(restaurant_id=r.id).all()
        d['orders_count'] = len(rest_orders)
        d['revenue'] = round(sum(float(o.total_amount) for o in rest_orders if o.status != 'Cancelled'), 2)
        results.append(d)
    return jsonify({'restaurants': results}), 200


@admin_bp.patch('/restaurants/<int:restaurant_id>/approval')
@roles_required('admin')
def update_restaurant_approval(restaurant_id: int):
    rest = Restaurant.query.get(restaurant_id)
    if not rest:
        return jsonify({'error': 'Restaurant not found'}), 404

    data = request.get_json(silent=True) or {}
    decision = data.get('approval_status')
    if decision not in ('approved', 'rejected', 'pending'):
        return jsonify({'error': 'approval_status must be approved, rejected, or pending'}), 400

    rest.approval_status = decision
    log_activity(
        actor_id=g.current_user.id,
        actor_role='admin',
        action=f'restaurant_{decision}',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Admin marked "{rest.name}" as {decision}',
    )
    db.session.commit()
    return jsonify({'message': f'Restaurant marked as {decision}', 'restaurant': rest.to_dict(include_owner=True)}), 200


@admin_bp.patch('/restaurants/<int:restaurant_id>/toggle-active')
@roles_required('admin')
def toggle_restaurant_active(restaurant_id: int):
    rest = Restaurant.query.get(restaurant_id)
    if not rest:
        return jsonify({'error': 'Restaurant not found'}), 404

    rest.is_active = not rest.is_active
    state_label = 'activated' if rest.is_active else 'deactivated'
    log_activity(
        actor_id=g.current_user.id,
        actor_role='admin',
        action=f'restaurant_{state_label}',
        entity_type='restaurant',
        entity_id=rest.id,
        details=f'Admin {state_label} restaurant "{rest.name}"',
    )
    db.session.commit()
    return jsonify({'message': f'Restaurant {state_label}', 'restaurant': rest.to_dict(include_owner=True)}), 200


@admin_bp.patch('/restaurants/<int:restaurant_id>/toggle-featured')
@roles_required('admin')
def toggle_restaurant_featured(restaurant_id: int):
    rest = Restaurant.query.get(restaurant_id)
    if not rest:
        return jsonify({'error': 'Restaurant not found'}), 404

    rest.is_featured = not rest.is_featured
    db.session.commit()
    return jsonify({'message': 'Featured status updated', 'restaurant': rest.to_dict(include_owner=True)}), 200


@admin_bp.get('/orders')
@roles_required('admin')
def list_all_orders():
    status_filter = (request.args.get('status') or '').strip()
    search = (request.args.get('search') or '').strip()

    query = Order.query
    if status_filter and status_filter != 'All':
        query = query.filter(Order.status == status_filter)
    if search:
        like_term = f'%{search}%'
        query = query.join(Restaurant).join(User).filter(
            or_(
                Order.order_number.ilike(like_term),
                Restaurant.name.ilike(like_term),
                User.name.ilike(like_term),
            )
        )

    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({'orders': [o.to_dict() for o in orders]}), 200


@admin_bp.patch('/orders/<int:order_id>/status')
@roles_required('admin')
def admin_update_order_status(order_id: int):
    order = Order.query.get(order_id)
    if not order:
        return jsonify({'error': 'Order not found'}), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    if new_status not in ORDER_STATUSES:
        return jsonify({'error': f'Invalid status. Must be one of {ORDER_STATUSES}'}), 400

    old_status = order.status
    order.status = new_status
    order.updated_at = datetime.now(timezone.utc)

    if new_status == 'Delivered' and order.payment and order.payment.payment_status == 'pending':
        order.payment.payment_status = 'paid'
    elif new_status == 'Cancelled' and order.payment and order.payment.payment_status == 'paid':
        order.payment.payment_status = 'refunded'

    log_activity(
        actor_id=g.current_user.id,
        actor_role='admin',
        action='admin_order_status_updated',
        entity_type='order',
        entity_id=order.id,
        details=f'Admin changed {order.order_number} from {old_status} to {new_status}',
    )
    db.session.commit()
    return jsonify({'message': f'Order updated to {new_status}', 'order': order.to_dict()}), 200


@admin_bp.get('/activity')
@roles_required('admin')
def list_platform_activity():
    logs = ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(50).all()
    return jsonify({'activity': [a.to_dict() for a in logs]}), 200
