import uuid
from datetime import datetime, timezone
from flask import Blueprint, current_app, g, jsonify, request
from backend.extensions import db
from backend.models.address import Address
from backend.models.menu import FoodItem
from backend.models.order import Order, OrderItem
from backend.models.payment import Payment
from backend.models.restaurant import Restaurant
from backend.models.review import Review
from backend.utils.activity_logger import log_activity
from backend.utils.auth_helpers import roles_required, token_required
from backend.utils.validators import validate_required_fields

orders_bp = Blueprint('orders', __name__, url_prefix='/api/orders')


@orders_bp.post('')
@roles_required('customer')
def create_order():
    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['restaurant_id', 'items', 'payment_method'])
    if err:
        return jsonify({'error': err}), 400

    restaurant_id = data.get('restaurant_id')
    raw_items = data.get('items')
    payment_method = data.get('payment_method')
    notes = (data.get('notes') or '').strip()

    if payment_method not in ('cod', 'demo_online'):
        return jsonify({'error': 'Payment method must be "cod" or "demo_online"'}), 400

    if not isinstance(raw_items, list) or len(raw_items) == 0:
        return jsonify({'error': 'Your cart cannot be empty'}), 400

    restaurant = Restaurant.query.filter_by(
        id=restaurant_id,
        approval_status='approved',
        is_active=True,
    ).first()
    if not restaurant:
        return jsonify({'error': 'Selected restaurant is unavailable'}), 404
    if not restaurant.is_open:
        return jsonify({'error': f'{restaurant.name} is currently closed for orders'}), 400

    # Resolve delivery address
    address_id = data.get('address_id')
    delivery_address_snapshot = ''
    resolved_address_id = None

    if address_id:
        addr = Address.query.filter_by(id=address_id, user_id=g.current_user.id).first()
        if not addr:
            return jsonify({'error': 'Selected delivery address was not found'}), 404
        resolved_address_id = addr.id
        delivery_address_snapshot = addr.formatted()
    elif isinstance(data.get('delivery_address'), dict):
        addr_data = data['delivery_address']
        addr_err = validate_required_fields(addr_data, ['street', 'city', 'state', 'postal_code'])
        if addr_err:
            return jsonify({'error': addr_err}), 400
        save_addr = bool(addr_data.get('save_address', True))
        instructions = (addr_data.get('delivery_instructions') or '').strip()
        if save_addr:
            existing_count = Address.query.filter_by(user_id=g.current_user.id).count()
            new_addr = Address(
                user_id=g.current_user.id,
                label=(addr_data.get('label') or 'Home').strip(),
                street=addr_data['street'].strip(),
                city=addr_data['city'].strip(),
                state=addr_data['state'].strip(),
                postal_code=addr_data['postal_code'].strip(),
                delivery_instructions=instructions,
                is_default=(existing_count == 0),
            )
            db.session.add(new_addr)
            db.session.flush()
            resolved_address_id = new_addr.id
            delivery_address_snapshot = new_addr.formatted()
        else:
            delivery_address_snapshot = (
                f"{addr_data['street'].strip()}, {addr_data['city'].strip()}, "
                f"{addr_data['state'].strip()} {addr_data['postal_code'].strip()}"
            )
            if instructions:
                delivery_address_snapshot += f" ({instructions})"
    elif isinstance(data.get('delivery_address'), str) and data['delivery_address'].strip():
        delivery_address_snapshot = data['delivery_address'].strip()
    else:
        return jsonify({'error': 'Please provide or select a delivery address'}), 400

    # Validate items and enforce single-restaurant invariant
    subtotal = 0.0
    prepared_items = []
    for entry in raw_items:
        if not isinstance(entry, dict):
            return jsonify({'error': 'Invalid cart item format'}), 400
        food_item_id = entry.get('food_item_id')
        quantity = entry.get('quantity', 0)
        if not isinstance(quantity, int) or quantity <= 0 or quantity > 50:
            return jsonify({'error': 'Item quantity must be between 1 and 50'}), 400

        food_item = FoodItem.query.get(food_item_id)
        if not food_item:
            return jsonify({'error': f'Food item #{food_item_id} was not found'}), 404
        if food_item.restaurant_id != restaurant.id:
            return jsonify({'error': 'Cannot combine items from multiple restaurants in a single order'}), 400
        if not food_item.is_available:
            return jsonify({'error': f'"{food_item.name}" is currently unavailable'}), 400

        line_total = round(float(food_item.price) * quantity, 2)
        subtotal += line_total
        prepared_items.append((food_item, quantity, line_total))

    subtotal = round(subtotal, 2)
    if subtotal < float(restaurant.min_order_amount):
        return jsonify({
            'error': f'Minimum order amount for {restaurant.name} is ${restaurant.min_order_amount:.2f}'
        }), 400

    delivery_fee = round(float(restaurant.delivery_fee), 2)
    tax_rate = float(current_app.config.get('TAX_RATE', 0.08))
    tax_amount = round(subtotal * tax_rate, 2)
    total_amount = round(subtotal + delivery_fee + tax_amount, 2)

    order_number = f"ORD-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    order = Order(
        order_number=order_number,
        customer_id=g.current_user.id,
        restaurant_id=restaurant.id,
        address_id=resolved_address_id,
        delivery_address_snapshot=delivery_address_snapshot,
        status='Pending',
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        tax_amount=tax_amount,
        total_amount=total_amount,
        notes=notes,
    )
    db.session.add(order)
    db.session.flush()

    for food_item, quantity, line_total in prepared_items:
        db.session.add(OrderItem(
            order_id=order.id,
            food_item_id=food_item.id,
            item_name_snapshot=food_item.name,
            unit_price=round(float(food_item.price), 2),
            quantity=quantity,
            total_price=line_total,
        ))

    # Note: Never store real card details. Only safe demo transaction reference is recorded.
    is_online = payment_method == 'demo_online'
    payment = Payment(
        order_id=order.id,
        payment_method=payment_method,
        payment_status='paid' if is_online else 'pending',
        transaction_ref=f'DEMO-TXN-{uuid.uuid4().hex[:10].upper()}' if is_online else None,
        amount=total_amount,
    )
    db.session.add(payment)

    log_activity(
        actor_id=g.current_user.id,
        actor_role='customer',
        action='order_placed',
        entity_type='order',
        entity_id=order.id,
        details=f'{g.current_user.name} placed {order.order_number} at {restaurant.name} (${total_amount:.2f})',
    )
    db.session.commit()

    return jsonify({
        'message': 'Order placed successfully',
        'order': order.to_dict(),
    }), 201


@orders_bp.get('')
@roles_required('customer')
def list_my_orders():
    orders = (
        Order.query
        .filter_by(customer_id=g.current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return jsonify({'orders': [o.to_dict() for o in orders]}), 200


@orders_bp.get('/<int:order_id>')
@token_required
def get_order_detail(order_id: int):
    order = Order.query.get(order_id)
    if not order:
        return jsonify({'error': 'Order not found'}), 404

    user = g.current_user
    if user.role == 'customer' and order.customer_id != user.id:
        return jsonify({'error': 'You do not have permission to view this order'}), 403
    if user.role == 'owner':
        if not order.restaurant or order.restaurant.owner_id != user.id:
            return jsonify({'error': 'You do not have permission to view this order'}), 403

    return jsonify({'order': order.to_dict()}), 200


@orders_bp.post('/<int:order_id>/cancel')
@roles_required('customer')
def cancel_order(order_id: int):
    order = Order.query.filter_by(id=order_id, customer_id=g.current_user.id).first()
    if not order:
        return jsonify({'error': 'Order not found'}), 404

    if order.status != 'Pending':
        return jsonify({'error': 'Only pending orders can be cancelled by customer'}), 400

    order.status = 'Cancelled'
    order.updated_at = datetime.now(timezone.utc)
    if order.payment and order.payment.payment_status == 'paid':
        order.payment.payment_status = 'refunded'

    log_activity(
        actor_id=g.current_user.id,
        actor_role='customer',
        action='order_cancelled',
        entity_type='order',
        entity_id=order.id,
        details=f'{g.current_user.name} cancelled order {order.order_number}',
    )
    db.session.commit()

    return jsonify({'message': 'Order cancelled', 'order': order.to_dict()}), 200


@orders_bp.post('/<int:order_id>/review')
@roles_required('customer')
def submit_review(order_id: int):
    order = Order.query.filter_by(id=order_id, customer_id=g.current_user.id).first()
    if not order:
        return jsonify({'error': 'Order not found'}), 404

    if order.status != 'Delivered':
        return jsonify({'error': 'You can only review completed (Delivered) orders'}), 400

    if order.review:
        return jsonify({'error': 'You have already reviewed this order'}), 409

    data = request.get_json(silent=True) or {}
    rating = data.get('rating')
    comment = (data.get('comment') or '').strip()

    if not isinstance(rating, int) or rating < 1 or rating > 5:
        return jsonify({'error': 'Rating must be an integer between 1 and 5'}), 400

    review = Review(
        order_id=order.id,
        customer_id=g.current_user.id,
        restaurant_id=order.restaurant_id,
        rating=rating,
        comment=comment,
    )
    db.session.add(review)

    log_activity(
        actor_id=g.current_user.id,
        actor_role='customer',
        action='review_submitted',
        entity_type='review',
        entity_id=order.restaurant_id,
        details=f'{g.current_user.name} rated {order.restaurant.name} {rating}/5',
    )
    db.session.commit()

    return jsonify({'message': 'Review submitted! Thank you.', 'review': review.to_dict(), 'order': order.to_dict()}), 201
