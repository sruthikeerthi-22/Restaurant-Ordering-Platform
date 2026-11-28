from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from backend.models.user import User


def generate_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        'sub': str(user.id),
        'email': user.email,
        'role': user.role,
        'iat': now,
        'exp': now + timedelta(hours=current_app.config.get('JWT_EXPIRATION_HOURS', 24)),
    }
    return jwt.encode(payload, current_app.config['SECRET_KEY'], algorithm='HS256')


def decode_token(token: str) -> dict:
    return jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])


def _extract_bearer_token() -> str | None:
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        return auth_header[7:].strip()
    return None


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({'error': 'Authentication token is missing'}), 401
        try:
            payload = decode_token(token)
            user_id = int(payload['sub'])
            user = User.query.get(user_id)
            if not user:
                return jsonify({'error': 'User account not found'}), 401
            if not user.is_active:
                return jsonify({'error': 'Your account has been deactivated. Contact platform support.'}), 403
            g.current_user = user
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Session expired. Please log in again.'}), 401
        except (jwt.InvalidTokenError, ValueError, KeyError):
            return jsonify({'error': 'Invalid authentication token'}), 401
        return f(*args, **kwargs)

    return decorated


def roles_required(*roles):
    def decorator(f):
        @wraps(f)
        @token_required
        def decorated(*args, **kwargs):
            if g.current_user.role not in roles:
                return jsonify({'error': 'You do not have permission to perform this action'}), 403
            return f(*args, **kwargs)

        return decorated

    return decorator
