from flask import Blueprint, g, jsonify, request
from backend.extensions import db
from backend.models.user import User
from backend.models.restaurant import Restaurant
from backend.utils.auth_helpers import generate_token, token_required
from backend.utils.validators import validate_email, validate_required_fields
from backend.utils.activity_logger import log_activity

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


@auth_bp.post('/register')
def register():
    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['name', 'email', 'password'])
    if err:
        return jsonify({'error': err}), 400

    name = data['name'].strip()
    email = data['email'].strip().lower()
    password = data['password']
    phone = (data.get('phone') or '').strip()
    role = (data.get('role') or 'customer').strip().lower()

    if role not in ('customer', 'owner'):
        return jsonify({'error': 'Role must be either customer or owner'}), 400
    if len(name) < 2:
        return jsonify({'error': 'Name must be at least 2 characters'}), 400
    if not validate_email(email):
        return jsonify({'error': 'Please provide a valid email address'}), 400
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'An account with this email already exists'}), 409

    user = User(name=name, email=email, phone=phone, role=role, is_active=True)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    log_activity(
        actor_id=user.id,
        actor_role=user.role,
        action='user_registered',
        entity_type='user',
        entity_id=user.id,
        details=f'{user.name} registered as {user.role}',
    )
    db.session.commit()

    token = generate_token(user)
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': user.to_dict(),
        'restaurant': None,
    }), 201


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['email', 'password'])
    if err:
        return jsonify({'error': err}), 400

    email = data['email'].strip().lower()
    password = data['password']
    expected_role = data.get('expected_role')

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.is_active:
        return jsonify({'error': 'Your account has been deactivated. Contact platform support.'}), 403

    if expected_role and user.role != expected_role:
        return jsonify({'error': f'This login portal requires a {expected_role} account'}), 403

    restaurant_data = None
    if user.role == 'owner':
        rest = Restaurant.query.filter_by(owner_id=user.id).first()
        restaurant_data = rest.to_dict() if rest else None

    token = generate_token(user)
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict(),
        'restaurant': restaurant_data,
    }), 200


@auth_bp.get('/me')
@token_required
def me():
    user = g.current_user
    restaurant_data = None
    if user.role == 'owner':
        rest = Restaurant.query.filter_by(owner_id=user.id).first()
        restaurant_data = rest.to_dict() if rest else None

    return jsonify({
        'user': user.to_dict(),
        'restaurant': restaurant_data,
    }), 200


@auth_bp.put('/profile')
@token_required
def update_profile():
    user = g.current_user
    data = request.get_json(silent=True) or {}

    if 'name' in data:
        name = (data['name'] or '').strip()
        if len(name) < 2:
            return jsonify({'error': 'Name must be at least 2 characters'}), 400
        user.name = name

    if 'phone' in data:
        user.phone = (data['phone'] or '').strip()

    if data.get('new_password'):
        current_password = data.get('current_password') or ''
        new_password = data['new_password']
        if not user.check_password(current_password):
            return jsonify({'error': 'Current password is incorrect'}), 400
        if len(new_password) < 6:
            return jsonify({'error': 'New password must be at least 6 characters'}), 400
        user.set_password(new_password)

    db.session.commit()
    return jsonify({
        'message': 'Profile updated successfully',
        'user': user.to_dict(),
    }), 200
