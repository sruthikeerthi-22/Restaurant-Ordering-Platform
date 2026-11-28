import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, '..'))
DATABASE_DIR = os.path.join(PROJECT_ROOT, 'database')
DATABASE_PATH = os.path.join(DATABASE_DIR, 'food_platform.db')


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'cravecraft-dev-secret-key-2026')
    SQLALCHEMY_DATABASE_URI = f'sqlite:///{DATABASE_PATH}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_EXPIRATION_HOURS = 24
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5MB upload limit
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}
    TAX_RATE = 0.08
