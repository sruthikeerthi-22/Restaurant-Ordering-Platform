import io
import os
import tempfile
import pytest
from backend.app import create_app
from backend.extensions import db
from backend.seed import seed_database


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / 'test_platform.db'
    upload_dir = tmp_path / 'uploads'
    upload_dir.mkdir(exist_ok=True)

    app = create_app({
        'TESTING': True,
        'SQLALCHEMY_DATABASE_URI': f'sqlite:///{db_file}',
        'UPLOAD_FOLDER': str(upload_dir),
    })

    # Seed into this temporary database
    with app.app_context():
        # Temporarily reuse seed logic directly via create_app override
        from backend.models import User
        if not User.query.first():
            # Call seed helpers using existing app context
            pass

    # Let's seed directly using a helper that operates on current app context
    with app.app_context():
        _seed_test_db()

    with app.test_client() as c:
        yield c


def _seed_test_db():
    from datetime import datetime, timezone
    from backend.models import (
        User,
        RestaurantCategory,
        Restaurant,
        FoodCategory,
        FoodItem,
        Address,
    )

    admin = User(name='Admin User', email='admin@test.com', role='admin', is_active=True)
    admin.set_password('Admin@123')

    cust = User(name='Test Customer', email='cust@test.com', role='customer', is_active=True)
    cust.set_password('Customer@123')

    owner1 = User(name='Owner One', email='owner1@test.com', role='owner', is_active=True)
    owner1.set_password('Owner@123')

    owner2 = User(name='Owner Two', email='owner2@test.com', role='owner', is_active=True)
    owner2.set_password('Owner@123')

    owner3 = User(name='Pending Owner', email='pending@test.com', role='owner', is_active=True)
    owner3.set_password('Owner@123')

    db.session.add_all([admin, cust, owner1, owner2, owner3])
    db.session.flush()

    addr = Address(
        user_id=cust.id,
        label='Home',
        street='100 Main St',
        city='Austin',
        state='TX',
        postal_code='78701',
        is_default=True,
    )
    db.session.add(addr)

    cat1 = RestaurantCategory(name='Indian', slug='indian', description='Indian food')
    cat2 = RestaurantCategory(name='Italian', slug='italian', description='Italian food')
    db.session.add_all([cat1, cat2])
    db.session.flush()

    r1 = Restaurant(
        owner_id=owner1.id,
        category_id=cat1.id,
        name='Spice Palace',
        description='Great Indian dishes',
        address='10 Spice Ave',
        city='Austin',
        delivery_fee=2.50,
        min_order_amount=10.0,
        price_tier='$$',
        is_featured=True,
        is_open=True,
        approval_status='approved',
        is_active=True,
    )
    r2 = Restaurant(
        owner_id=owner2.id,
        category_id=cat2.id,
        name='Pasta House',
        description='Handmade pasta',
        address='20 Pasta Rd',
        city='Austin',
        delivery_fee=3.00,
        min_order_amount=10.0,
        price_tier='$$',
        is_featured=False,
        is_open=True,
        approval_status='approved',
        is_active=True,
    )
    r3 = Restaurant(
        owner_id=owner3.id,
        category_id=cat1.id,
        name='Pending Kitchen',
        description='Awaiting approval',
        address='30 New St',
        city='Austin',
        approval_status='pending',
        is_active=True,
    )
    db.session.add_all([r1, r2, r3])
    db.session.flush()

    fc1 = FoodCategory(restaurant_id=r1.id, name='Mains', sort_order=0)
    fc2 = FoodCategory(restaurant_id=r2.id, name='Pasta', sort_order=0)
    db.session.add_all([fc1, fc2])
    db.session.flush()

    fi1 = FoodItem(restaurant_id=r1.id, category_id=fc1.id, name='Butter Chicken', price=15.00, is_veg=False, is_available=True, is_popular=True)
    fi2 = FoodItem(restaurant_id=r1.id, category_id=fc1.id, name='Garlic Naan', price=4.00, is_veg=True, is_available=True)
    fi3 = FoodItem(restaurant_id=r2.id, category_id=fc2.id, name='Truffle Pasta', price=18.00, is_veg=True, is_available=True)
    db.session.add_all([fi1, fi2, fi3])
    db.session.commit()


def _login(client, email, password, expected_role=None):
    payload = {'email': email, 'password': password}
    if expected_role:
        payload['expected_role'] = expected_role
    resp = client.post('/api/auth/login', json=payload)
    assert resp.status_code == 200
    return resp.get_json()['token']


def test_health_and_public_browsing(client):
    assert client.get('/api/health').status_code == 200

    res = client.get('/api/restaurants')
    assert res.status_code == 200
    data = res.get_json()
    # Pending restaurant must NOT appear in public listing
    names = [r['name'] for r in data['restaurants']]
    assert 'Spice Palace' in names
    assert 'Pasta House' in names
    assert 'Pending Kitchen' not in names

    # Search by food item name
    search_res = client.get('/api/restaurants?search=Butter%20Chicken')
    assert search_res.status_code == 200
    assert len(search_res.get_json()['restaurants']) == 1
    assert search_res.get_json()['restaurants'][0]['name'] == 'Spice Palace'


def test_customer_registration_role_protection_and_checkout_workflow(client):
    # Register new customer
    reg = client.post('/api/auth/register', json={
        'name': 'New Diner',
        'email': 'newdiner@test.com',
        'password': 'Password123',
        'phone': '555-1234',
        'role': 'customer',
    })
    assert reg.status_code == 201
    cust_token = reg.get_json()['token']
    cust_headers = {'Authorization': f'Bearer {cust_token}'}

    # Customer cannot access owner or admin routes
    assert client.get('/api/owner/dashboard', headers=cust_headers).status_code == 403
    assert client.get('/api/admin/dashboard', headers=cust_headers).status_code == 403

    # Cannot register directly as admin
    bad_reg = client.post('/api/auth/register', json={
        'name': 'Hacker',
        'email': 'hacker@test.com',
        'password': 'Password123',
        'role': 'admin',
    })
    assert bad_reg.status_code == 400

    # Save delivery address
    addr_resp = client.post('/api/customer/addresses', headers=cust_headers, json={
        'label': 'Home',
        'street': '500 Oak St',
        'city': 'Austin',
        'state': 'TX',
        'postal_code': '78702',
    })
    assert addr_resp.status_code == 201
    addr_id = addr_resp.get_json()['address']['id']

    # Attempt multi-restaurant cart -> must be rejected
    bad_order = client.post('/api/orders', headers=cust_headers, json={
        'restaurant_id': 1,
        'address_id': addr_id,
        'payment_method': 'demo_online',
        'items': [
            {'food_item_id': 1, 'quantity': 1},
            {'food_item_id': 3, 'quantity': 1},  # belongs to restaurant 2
        ],
    })
    assert bad_order.status_code == 400
    assert 'multiple restaurants' in bad_order.get_json()['error'].lower()

    # Valid order placement
    order_resp = client.post('/api/orders', headers=cust_headers, json={
        'restaurant_id': 1,
        'address_id': addr_id,
        'payment_method': 'demo_online',
        'items': [
            {'food_item_id': 1, 'quantity': 1},  # $15
            {'food_item_id': 2, 'quantity': 2},  # $8
        ],
    })
    assert order_resp.status_code == 201
    order = order_resp.get_json()['order']
    assert order['subtotal'] == 23.00
    assert order['delivery_fee'] == 2.50
    assert order['tax_amount'] == 1.84
    assert order['total_amount'] == 27.34
    assert order['status'] == 'Pending'
    assert order['payment']['payment_status'] == 'paid'
    assert order['payment']['transaction_ref'].startswith('DEMO-TXN-')

    # Owner logs in and advances order statuses through valid transitions
    owner_token = _login(client, 'owner1@test.com', 'Owner@123')
    owner_headers = {'Authorization': f'Bearer {owner_token}'}

    # Invalid jump from Pending directly to Delivered must fail
    bad_trans = client.patch(f"/api/owner/orders/{order['id']}/status", headers=owner_headers, json={'status': 'Delivered'})
    assert bad_trans.status_code == 400

    for next_st in ['Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Delivered']:
        ok_trans = client.patch(f"/api/owner/orders/{order['id']}/status", headers=owner_headers, json={'status': next_st})
        assert ok_trans.status_code == 200
        assert ok_trans.get_json()['order']['status'] == next_st

    # Customer submits rating & review after delivery
    rev_resp = client.post(f"/api/orders/{order['id']}/review", headers=cust_headers, json={
        'rating': 5,
        'comment': 'Delicious butter chicken and warm naan!',
    })
    assert rev_resp.status_code == 201

    # Restaurant detail should reflect new rating 5.0
    rest_detail = client.get('/api/restaurants/1').get_json()
    assert rest_detail['restaurant']['rating'] == 5.0
    assert rest_detail['restaurant']['review_count'] == 1


def test_owner_menu_upload_and_admin_workflows(client):
    owner_token = _login(client, 'owner1@test.com', 'Owner@123')
    owner_headers = {'Authorization': f'Bearer {owner_token}'}

    # Owner dashboard KPIs
    dash = client.get('/api/owner/dashboard', headers=owner_headers)
    assert dash.status_code == 200
    assert dash.get_json()['restaurant']['name'] == 'Spice Palace'

    # Upload an image
    img_data = {'image': (io.BytesIO(b'\x89PNG\r\n\x1a\nfakeimg'), 'dish.png')}
    up = client.post('/api/owner/upload-image', headers=owner_headers, data=img_data, content_type='multipart/form-data')
    assert up.status_code == 201
    img_url = up.get_json()['image_url']
    assert img_url.startswith('/api/uploads/')

    # Add menu item & toggle availability
    add_item = client.post('/api/owner/menu', headers=owner_headers, json={
        'name': 'Mango Lassi',
        'description': 'Fresh mango yogurt smoothie',
        'price': 5.50,
        'category_id': 1,
        'image_url': img_url,
        'is_veg': True,
    })
    assert add_item.status_code == 201
    item_id = add_item.get_json()['item']['id']

    toggle = client.patch(f'/api/owner/menu/{item_id}/availability', headers=owner_headers, json={'is_available': False})
    assert toggle.status_code == 200
    assert toggle.get_json()['item']['is_available'] is False

    # Admin logs in
    admin_token = _login(client, 'admin@test.com', 'Admin@123', expected_role='admin')
    admin_headers = {'Authorization': f'Bearer {admin_token}'}

    admin_dash = client.get('/api/admin/dashboard', headers=admin_headers)
    assert admin_dash.status_code == 200
    assert admin_dash.get_json()['stats']['pending_approvals'] == 1

    # Admin approves Pending Kitchen (id=3)
    approve = client.patch('/api/admin/restaurants/3/approval', headers=admin_headers, json={'approval_status': 'approved'})
    assert approve.status_code == 200
    assert approve.get_json()['restaurant']['approval_status'] == 'approved'

    # Now Pending Kitchen appears in public listing
    pub_names = [r['name'] for r in client.get('/api/restaurants').get_json()['restaurants']]
    assert 'Pending Kitchen' in pub_names

    # Admin deactivates customer account (id=2) and verifies login blocked
    deact = client.patch('/api/admin/users/2/toggle-active', headers=admin_headers)
    assert deact.status_code == 200
    assert deact.get_json()['user']['is_active'] is False

    blocked_login = client.post('/api/auth/login', json={'email': 'cust@test.com', 'password': 'Customer@123'})
    assert blocked_login.status_code == 403
