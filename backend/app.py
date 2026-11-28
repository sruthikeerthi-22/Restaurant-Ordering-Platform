import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from backend.config import Config, DATABASE_DIR
from backend.extensions import db
from backend.routes import ALL_BLUEPRINTS


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    os.makedirs(DATABASE_DIR, exist_ok=True)
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    CORS(app, resources={r'/api/*': {'origins': '*'}})
    db.init_app(app)

    for bp in ALL_BLUEPRINTS:
        app.register_blueprint(bp)

    @app.get('/api/health')
    def health_check():
        return jsonify({'status': 'ok', 'service': 'CraveCraft Food Ordering API'}), 200

    @app.get('/api/uploads/<path:filename>')
    def serve_uploaded_file(filename: str):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({'error': 'Resource not found'}), 404

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({'error': 'Uploaded file is too large (max 5 MB)'}), 413

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({'error': 'An unexpected server error occurred'}), 500

    with app.app_context():
        import backend.models  # noqa: F401
        db.create_all()

    return app


if __name__ == '__main__':
    application = create_app()
    port = int(os.environ.get('PORT', 5001))
    application.run(host='127.0.0.1', port=port, debug=True)
