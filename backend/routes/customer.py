from flask import Blueprint, g, jsonify, request
from backend.extensions import db
from backend.models.address import Address
from backend.utils.auth_helpers import token_required
from backend.utils.validators import validate_required_fields

customer_bp = Blueprint('customer', __name__, url_prefix='/api/customer')


@customer_bp.get('/addresses')
@token_required
def list_addresses():
    addresses = (
        Address.query
        .filter_by(user_id=g.current_user.id)
        .order_by(Address.is_default.desc(), Address.created_at.desc())
        .all()
    )
    return jsonify({'addresses': [a.to_dict() for a in addresses]}), 200


@customer_bp.post('/addresses')
@token_required
def create_address():
    data = request.get_json(silent=True) or {}
    err = validate_required_fields(data, ['street', 'city', 'state', 'postal_code'])
    if err:
        return jsonify({'error': err}), 400

    is_default = bool(data.get('is_default', False))
    existing_count = Address.query.filter_by(user_id=g.current_user.id).count()
    if existing_count == 0:
        is_default = True

    if is_default:
        Address.query.filter_by(user_id=g.current_user.id).update({'is_default': False})

    address = Address(
        user_id=g.current_user.id,
        label=(data.get('label') or 'Home').strip(),
        street=data['street'].strip(),
        city=data['city'].strip(),
        state=data['state'].strip(),
        postal_code=data['postal_code'].strip(),
        delivery_instructions=(data.get('delivery_instructions') or '').strip(),
        is_default=is_default,
    )
    db.session.add(address)
    db.session.commit()

    return jsonify({'message': 'Address saved', 'address': address.to_dict()}), 201


@customer_bp.put('/addresses/<int:addr_id>')
@token_required
def update_address(addr_id: int):
    address = Address.query.filter_by(id=addr_id, user_id=g.current_user.id).first()
    if not address:
        return jsonify({'error': 'Address not found'}), 404

    data = request.get_json(silent=True) or {}
    for field in ('label', 'street', 'city', 'state', 'postal_code', 'delivery_instructions'):
        if field in data and data[field] is not None:
            val = str(data[field]).strip()
            if field in ('street', 'city', 'state', 'postal_code') and not val:
                return jsonify({'error': f'Field "{field}" cannot be empty'}), 400
            setattr(address, field, val)

    if data.get('is_default') is True:
        Address.query.filter_by(user_id=g.current_user.id).update({'is_default': False})
        address.is_default = True

    db.session.commit()
    return jsonify({'message': 'Address updated', 'address': address.to_dict()}), 200


@customer_bp.delete('/addresses/<int:addr_id>')
@token_required
def delete_address(addr_id: int):
    address = Address.query.filter_by(id=addr_id, user_id=g.current_user.id).first()
    if not address:
        return jsonify({'error': 'Address not found'}), 404

    was_default = address.is_default
    db.session.delete(address)
    db.session.flush()

    if was_default:
        next_addr = Address.query.filter_by(user_id=g.current_user.id).first()
        if next_addr:
            next_addr.is_default = True

    db.session.commit()
    return jsonify({'message': 'Address deleted'}), 200
