from datetime import datetime, timedelta, timezone
import uuid
from backend.app import create_app
from backend.extensions import db
from backend.models import (
    ActivityLog,
    Address,
    FoodCategory,
    FoodItem,
    Order,
    OrderItem,
    Payment,
    Restaurant,
    RestaurantCategory,
    Review,
    User,
)


def seed_database(reset: bool = True) -> None:
    app = create_app()
    with app.app_context():
        if reset:
            db.drop_all()
            db.create_all()
        elif User.query.first():
            print('Database already contains data. Pass reset=True to reseed.')
            return

        now = datetime.now(timezone.utc)

        # 1. Admin & Customers
        admin = User(
            name='Elena Vance',
            email='admin@cravecraft.com',
            phone='+1-555-0100',
            role='admin',
            is_active=True,
        )
        admin.set_password('Admin@123')

        customers_spec = [
            ('Maya Lin', 'maya@cravecraft.com', '+1-555-0141'),
            ('Alex Rivera', 'alex@cravecraft.com', '+1-555-0142'),
            ('Priya Nair', 'priya@cravecraft.com', '+1-555-0143'),
        ]
        customers = []
        for name, email, phone in customers_spec:
            u = User(name=name, email=email, phone=phone, role='customer', is_active=True)
            u.set_password('Customer@123')
            customers.append(u)

        owners_spec = [
            ('Vikram Malhotra', 'owner1@cravecraft.com', '+1-555-0201'),
            ('Marco Bellini', 'owner2@cravecraft.com', '+1-555-0202'),
            ('Kenji Takahashi', 'owner3@cravecraft.com', '+1-555-0203'),
            ('Samira Brooks', 'owner4@cravecraft.com', '+1-555-0204'),
            ('Claire Bennett', 'owner5@cravecraft.com', '+1-555-0205'),
            ('Mateo Alvarez', 'owner6@cravecraft.com', '+1-555-0206'),
            ('Arjun Subramanian', 'owner7@cravecraft.com', '+1-555-0207'),
            ('Nadia Laurent', 'owner8@cravecraft.com', '+1-555-0208'),
            ('Wei Chen', 'owner9@cravecraft.com', '+1-555-0209'),
            ('Rohan Kapoor', 'owner10@cravecraft.com', '+1-555-0210'),
        ]
        owners = []
        for name, email, phone in owners_spec:
            u = User(name=name, email=email, phone=phone, role='owner', is_active=True)
            u.set_password('Owner@123')
            owners.append(u)

        db.session.add_all([admin, *customers, *owners])
        db.session.flush()

        # 2. Addresses for Customers
        addresses = [
            Address(
                user_id=customers[0].id,
                label='Home',
                street='742 Evergreen Terrace, Apt 4B',
                city='Austin',
                state='TX',
                postal_code='78701',
                delivery_instructions='Ring bell twice, leave at concierge if away',
                is_default=True,
            ),
            Address(
                user_id=customers[0].id,
                label='Work',
                street='301 Congress Ave, Floor 9',
                city='Austin',
                state='TX',
                postal_code='78701',
                delivery_instructions='Call upon arrival at lobby',
                is_default=False,
            ),
            Address(
                user_id=customers[1].id,
                label='Home',
                street='118 South Lamar Blvd, Unit 12',
                city='Austin',
                state='TX',
                postal_code='78704',
                delivery_instructions='Gate code #4421',
                is_default=True,
            ),
            Address(
                user_id=customers[2].id,
                label='Home',
                street='2405 Guadalupe St',
                city='Austin',
                state='TX',
                postal_code='78705',
                delivery_instructions='Front porch table',
                is_default=True,
            ),
        ]
        db.session.add_all(addresses)
        db.session.flush()

        # 3. Cuisine Categories
        cat_specs = [
            ('North Indian', 'north-indian', 'Rich curries, tandoori grills & saffron biryanis', '/images/cuisine_indian.jpg'),
            ('Italian', 'italian', 'Wood-fired Neapolitan pizzas & handmade pasta', '/images/cuisine_italian.jpg'),
            ('Asian & Ramen', 'asian-ramen', 'Artisanal ramen, sushi rolls & wok-tossed classics', '/images/cuisine_asian.jpg'),
            ('Burgers & Grill', 'burgers-grill', 'Brioche smash burgers, crispy fries & shakes', '/images/cuisine_burgers.jpg'),
            ('Healthy & Bowls', 'healthy-bowls', 'Mediterranean grain bowls, salads & cold-pressed plates', '/images/cuisine_healthy.jpg'),
            ('Mexican', 'mexican', 'Street tacos, fresh guacamole & hearty burrito bowls', '/images/cuisine_mexican.svg'),
            ('South Indian', 'south-indian', 'Crispy dosas, fluffy idlis & filter coffee', '/images/cuisine_south_indian.svg'),
            ('Desserts & Bakery', 'desserts-bakery', 'Warm lava cakes, tiramisu & artisan gelato', '/images/cuisine_desserts.svg'),
        ]
        categories = {}
        for name, slug, desc, img in cat_specs:
            c = RestaurantCategory(name=name, slug=slug, description=desc, image_url=img)
            db.session.add(c)
            categories[slug] = c
        db.session.flush()

        # 4. Restaurants (9 approved + 1 pending)
        rest_specs = [
            {
                'owner': owners[0],
                'cat': categories['north-indian'],
                'name': 'Saffron & Copper',
                'desc': 'Slow-simmered Mughlai curries, charcoal-kissed tandoor plates, and aromatic dum biryani crafted with heirloom spices.',
                'address': '412 West 6th Street',
                'city': 'Austin',
                'phone': '+1-555-3101',
                'img': '/images/cuisine_indian.jpg',
                'banner': '/images/cuisine_indian.jpg',
                'min_t': 25, 'max_t': 35, 'fee': 2.49, 'min_ord': 12.0, 'tier': '$$',
                'featured': True, 'open': True, 'status': 'approved',
                'menu': {
                    'Signature Curries': [
                        ('Old Delhi Butter Chicken', 'Chargrilled chicken tikka simmered in velvety tomato-fenugreek makhani gravy.', 16.50, '/images/dish_butter_chicken.jpg', False, True, True),
                        ('Paneer Tikka Masala', 'Smoked cottage cheese cubes folded into spiced onion-tomato masala.', 14.99, '/images/dish_butter_chicken.jpg', True, True, False),
                    ],
                    'Biryani & Breads': [
                        ('Hyderabadi Dum Biryani', 'Long-grain saffron basmati layered with spiced chicken, caramelized onions, and mint raita.', 17.50, '/images/dish_biryani.jpg', False, True, True),
                        ('Garlic Coriander Naan', 'Clay-oven leavened flatbread brushed with roasted garlic butter.', 4.50, '/images/dish_naan.jpg', True, True, False),
                    ],
                    'Beverages & Sweets': [
                        ('Alphonso Mango Lassi', 'Chilled whipped yogurt blended with sweet Alphonso mango pulp and cardamom.', 5.50, '/images/cuisine_beverages.svg', True, True, True),
                        ('Warm Gulab Jamun', 'Golden milk dumplings soaked in rose-saffron syrup.', 6.00, '/images/cuisine_desserts.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[1],
                'cat': categories['italian'],
                'name': 'Napoli Woodfire',
                'desc': '72-hour fermented Neapolitan sourdough pizzas baked at 900°F alongside handmade bronze-die pasta.',
                'address': '805 East Cesar Chavez St',
                'city': 'Austin',
                'phone': '+1-555-3102',
                'img': '/images/cuisine_italian.jpg',
                'banner': '/images/cuisine_italian.jpg',
                'min_t': 20, 'max_t': 30, 'fee': 2.99, 'min_ord': 15.0, 'tier': '$$',
                'featured': True, 'open': True, 'status': 'approved',
                'menu': {
                    'Woodfire Pizzas': [
                        ('Margherita Di Bufala', 'San Marzano tomato sauce, fior di latte mozzarella, fresh basil, and cold-pressed olive oil.', 15.99, '/images/dish_pizza.jpg', True, True, True),
                        ('Pepperoni Diavola', 'Crispy cup-and-char pepperoni, Calabrian chili honey, and aged provolone.', 18.25, '/images/dish_pizza.jpg', False, True, False),
                    ],
                    'Handmade Pasta': [
                        ('Black Truffle Fettuccine', 'Silky egg fettuccine tossed in Parmigiano Reggiano cream and shaved black truffle.', 19.50, '/images/dish_pasta.jpg', True, True, True),
                        ('Creamy Basil Pesto Penne', 'Genovese sweet basil pesto, toasted pine nuts, and blistered cherry tomatoes.', 16.00, '/images/dish_pasta.jpg', True, True, False),
                    ],
                    'Dolci & Drinks': [
                        ('Tiramisu Classico', 'Espresso-soaked savoiardi layered with whipped mascarpone and Dutch cocoa.', 8.50, '/images/cuisine_desserts.svg', True, True, False),
                        ('Sparkling Citrus Soda', 'Refreshing Italian blood orange and lemon spritz.', 4.25, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[2],
                'cat': categories['asian-ramen'],
                'name': 'Kurogane Ramen & Sushi',
                'desc': '18-hour simmered tonkotsu broths, crisp pan-seared gyoza, and sashimi-grade maki rolls.',
                'address': '1210 South Congress Ave',
                'city': 'Austin',
                'phone': '+1-555-3103',
                'img': '/images/cuisine_asian.jpg',
                'banner': '/images/cuisine_asian.jpg',
                'min_t': 25, 'max_t': 40, 'fee': 3.49, 'min_ord': 15.0, 'tier': '$$$',
                'featured': True, 'open': True, 'status': 'approved',
                'menu': {
                    'Artisanal Ramen': [
                        ('Kurogane Tonkotsu Ramen', 'Rich pork bone broth, torched chashu belly, ajitama soft egg, bamboo shoots, and scallions.', 17.99, '/images/dish_ramen.jpg', False, True, True),
                        ('Spicy Miso Mushroom Ramen', 'Roasted shiitake miso broth, crispy tofu, sweet corn, and chili oil.', 16.50, '/images/dish_ramen.jpg', True, True, False),
                    ],
                    'Sushi & Small Plates': [
                        ('Crispy Pork & Ginger Gyoza', 'Six pan-seared dumplings with black vinegar ponzu dipping sauce.', 9.50, '/images/dish_gyoza.jpg', False, True, True),
                        ('Fresh Salmon Avocado Roll', 'Atlantic salmon, Hass avocado, cucumber, and toasted sesame (8 pcs).', 14.50, '/images/dish_sushi.jpg', False, True, True),
                        ('Spicy Tuna Crunch Roll', 'Sashimi tuna tossed in sriracha mayo with tempura crisp.', 15.25, '/images/dish_sushi.jpg', False, True, False),
                    ],
                    'Beverages': [
                        ('Yuzu Iced Green Tea', 'Cold-brewed Japanese sencha infused with bright yuzu citrus.', 4.75, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[3],
                'cat': categories['burgers-grill'],
                'name': 'Brioche & Smash',
                'desc': 'Crispy-edged double smash burgers on house-baked butter brioche with rosemary sea-salt fries.',
                'address': '215 Barton Springs Rd',
                'city': 'Austin',
                'phone': '+1-555-3104',
                'img': '/images/cuisine_burgers.jpg',
                'banner': '/images/cuisine_burgers.jpg',
                'min_t': 15, 'max_t': 25, 'fee': 1.99, 'min_ord': 8.0, 'tier': '$',
                'featured': True, 'open': True, 'status': 'approved',
                'menu': {
                    'Smash Burgers': [
                        ('Classic Double Smash', 'Two lacy-edged beef patties, aged cheddar, caramelized onions, house pickles, and smoky sauce.', 12.99, '/images/dish_burger.jpg', False, True, True),
                        ('Truffle Swiss Burger', 'Double smash patties, melted Swiss cheese, roasted cremini mushrooms, and garlic aioli.', 14.25, '/images/dish_combo_burger.jpg', False, True, False),
                        ('Crispy Plant Smash', 'Chargrilled plant-based patty with vegan cheddar and crispy shallots.', 12.50, '/images/dish_burger.jpg', True, True, False),
                    ],
                    'Sides & Shakes': [
                        ('Rosemary Sea-Salt Fries', 'Twice-cooked skin-on fries tossed with fresh rosemary and truffle dip.', 5.49, '/images/dish_fries.jpg', True, True, True),
                        ('Salted Caramel Shake', 'Hand-spun vanilla bean ice cream with burnt caramel drizzle.', 6.25, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[4],
                'cat': categories['healthy-bowls'],
                'name': 'Verdant Harvest Kitchen',
                'desc': 'Wholesome, chef-composed Mediterranean grain bowls, vibrant greens, and house-whipped hummus.',
                'address': '504 West 2nd Street',
                'city': 'Austin',
                'phone': '+1-555-3105',
                'img': '/images/cuisine_healthy.jpg',
                'banner': '/images/cuisine_healthy.jpg',
                'min_t': 18, 'max_t': 28, 'fee': 1.99, 'min_ord': 10.0, 'tier': '$$',
                'featured': True, 'open': True, 'status': 'approved',
                'menu': {
                    'Signature Bowls': [
                        ('Avocado & Quinoa Harvest Bowl', 'Tri-color quinoa, roasted sweet potato, Hass avocado, spiced chickpeas, hummus, and tahini.', 14.99, '/images/cuisine_healthy.jpg', True, True, True),
                        ('Mediterranean Grilled Chicken Bowl', 'Herb-marinated chicken breast, cherry tomatoes, cucumber, Kalamata olives, feta, and lemon hummus.', 16.25, '/images/dish_med_bowl.jpg', False, True, True),
                        ('Harissa Falafel Power Bowl', 'Crispy herb falafel, pickled red cabbage, arugula, and garlic yogurt drizzle.', 13.99, '/images/cuisine_healthy.jpg', True, True, False),
                    ],
                    'Plates & Smoothies': [
                        ('Whipped Hummus & Warm Pita', 'Creamy tahini hummus topped with smoked paprika and olive oil.', 8.50, '/images/dish_med_bowl.jpg', True, True, False),
                        ('Cold-Pressed Citrus Cooler', 'Fresh orange, ginger, and turmeric cold-pressed refresher.', 5.75, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[5],
                'cat': categories['mexican'],
                'name': 'Taqueria Sol',
                'desc': 'Handmade heirloom corn tortillas, slow-braised meats, charred salsas, and tableside guacamole.',
                'address': '1602 East 6th Street',
                'city': 'Austin',
                'phone': '+1-555-3106',
                'img': '/images/cuisine_mexican.svg',
                'banner': '/images/cuisine_mexican.svg',
                'min_t': 18, 'max_t': 28, 'fee': 1.49, 'min_ord': 8.0, 'tier': '$',
                'featured': False, 'open': True, 'status': 'approved',
                'menu': {
                    'Street Tacos': [
                        ('Tacos Al Pastor (3 pcs)', 'Achiote-marinated pork, charred pineapple, cilantro, and onion on warm corn tortillas.', 11.99, '/images/cuisine_mexican.svg', False, True, True),
                        ('Roasted Cauliflower & Black Bean Tacos', 'Spiced crispy cauliflower, avocado crema, and pickled jalapeno.', 10.99, '/images/cuisine_mexican.svg', True, True, False),
                    ],
                    'Bowls & Dips': [
                        ('Guacamole & Blue Corn Chips', 'Freshly mashed Hass avocado with lime, serrano chili, and pico de gallo.', 8.25, '/images/cuisine_mexican.svg', True, True, False),
                        ('Charred Chicken Burrito Bowl', 'Cilantro-lime rice, black beans, roasted corn, salsa verde, and queso fresco.', 13.50, '/images/dish_med_bowl.jpg', False, True, False),
                    ],
                    'Sweet & Drinks': [
                        ('Cinnamon Sugar Churros', 'Warm crispy churros with dark chocolate dipping sauce.', 6.50, '/images/cuisine_desserts.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[6],
                'cat': categories['south-indian'],
                'name': 'Madras Tiffin House',
                'desc': 'Authentic fermented rice-lentil crepes, stone-ground chutneys, aromatic sambar, and brass-cup filter coffee.',
                'address': '9120 Burnet Road',
                'city': 'Austin',
                'phone': '+1-555-3107',
                'img': '/images/cuisine_south_indian.svg',
                'banner': '/images/cuisine_south_indian.svg',
                'min_t': 20, 'max_t': 32, 'fee': 1.99, 'min_ord': 10.0, 'tier': '$',
                'featured': False, 'open': True, 'status': 'approved',
                'menu': {
                    'Dosas & Idli': [
                        ('Ghee Roast Masala Dosa', 'Paper-thin golden crepe filled with spiced potato masala, served with 3 chutneys & sambar.', 11.99, '/images/cuisine_south_indian.svg', True, True, True),
                        ('Steamed Idli & Crispy Vada Combo', 'Three pillowy steamed rice cakes and two crunchy lentil donuts.', 9.50, '/images/cuisine_south_indian.svg', True, True, False),
                    ],
                    'Rice & Mains': [
                        ('Chettinad Veg Biryani', 'Fragrant seeraga samba rice cooked with roasted whole spices and vegetables.', 13.50, '/images/dish_biryani.jpg', True, True, False),
                        ('Malabar Parotta & Korma', 'Flaky layered flatbread served with cashew-coconut vegetable korma.', 12.25, '/images/dish_naan.jpg', True, True, False),
                    ],
                    'Beverages': [
                        ('Madras Degree Filter Coffee', 'Slow-dripped dark roast chicory coffee frothed with steamed milk.', 4.25, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[7],
                'cat': categories['desserts-bakery'],
                'name': 'Velvet Crumb Patisserie',
                'desc': 'Small-batch European pastries, molten chocolate cakes, artisanal gelato, and specialty cold brew.',
                'address': '310 West 2nd Street',
                'city': 'Austin',
                'phone': '+1-555-3108',
                'img': '/images/cuisine_desserts.svg',
                'banner': '/images/cuisine_desserts.svg',
                'min_t': 15, 'max_t': 25, 'fee': 2.49, 'min_ord': 10.0, 'tier': '$$',
                'featured': False, 'open': True, 'status': 'approved',
                'menu': {
                    'Signature Cakes': [
                        ('Belgian Chocolate Lava Cake', 'Warm dark chocolate souffle cake with a molten ganache center and vanilla bean gelato.', 9.99, '/images/cuisine_desserts.svg', True, True, True),
                        ('Artisan Mascarpone Tiramisu', 'Layered ladyfingers steeped in single-origin espresso and sweet mascarpone.', 9.25, '/images/cuisine_desserts.svg', True, True, False),
                        ('Pistachio Rose Tres Leches', 'Delicate sponge soaked in saffron-cardamom milk topped with roasted pistachios.', 9.75, '/images/cuisine_desserts.svg', True, True, False),
                    ],
                    'Coffee & Cold Brew': [
                        ('Vanilla Cream Cold Brew', '16-hour steeped cold brew topped with Madagascar vanilla sweet cream.', 5.49, '/images/cuisine_beverages.svg', True, True, True),
                        ('Berry Hibiscus Sparkler', 'Botanical iced refresher with muddled blackberries.', 4.99, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[8],
                'cat': categories['asian-ramen'],
                'name': 'Bamboo Dragon Wok',
                'desc': 'High-flame Sichuan wok noodles, hand-folded dim sum, and fragrant Southeast Asian curries.',
                'address': '6400 North Lamar Blvd',
                'city': 'Austin',
                'phone': '+1-555-3109',
                'img': '/images/dish_gyoza.jpg',
                'banner': '/images/cuisine_asian.jpg',
                'min_t': 22, 'max_t': 35, 'fee': 1.99, 'min_ord': 10.0, 'tier': '$',
                'featured': False, 'open': True, 'status': 'approved',
                'menu': {
                    'Wok & Noodles': [
                        ('Schezwan Chili Garlic Noodles', 'Wok-charred wheat noodles tossed with charred scallions, bell peppers, and chili crisp.', 12.99, '/images/dish_ramen.jpg', True, True, False),
                        ('Crispy Kung Pao Chicken', 'Velveted chicken, roasted peanuts, dried red chilies, and sweet-savory glaze.', 14.50, '/images/dish_gyoza.jpg', False, True, False),
                    ],
                    'Dim Sum & Bowls': [
                        ('Pan-Seared Dim Sum Platter', 'Assorted chicken and vegetable dumplings with sesame soy drizzle.', 10.99, '/images/dish_gyoza.jpg', False, True, False),
                        ('Spicy Salmon Poke Bowl', 'Sushi rice, marinated salmon, edamame, avocado, and spicy mayo.', 15.99, '/images/dish_sushi.jpg', False, True, False),
                    ],
                    'Drinks': [
                        ('Lychee Jasmine Iced Tea', 'Floral jasmine tea shaken with chilled lychee nectar.', 4.50, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
            {
                'owner': owners[9],
                'cat': categories['north-indian'],
                'name': 'Spice Route Tandoor',
                'desc': 'Charcoal tandoori platters, slow-cooked black lentils, and royal Awadhi biryanis.',
                'address': '4801 Burnet Road',
                'city': 'Austin',
                'phone': '+1-555-3110',
                'img': '/images/dish_royal_biryani.jpg',
                'banner': '/images/cuisine_indian.jpg',
                'min_t': 25, 'max_t': 40, 'fee': 2.50, 'min_ord': 12.0, 'tier': '$$',
                'featured': False, 'open': True, 'status': 'pending',
                'menu': {
                    'Tandoor & Mains': [
                        ('Tandoori Chicken Platter', 'Yogurt-and-spice marinated half chicken roasted over charcoal.', 16.99, '/images/dish_butter_chicken.jpg', False, True, False),
                        ('Awadhi Mutton Biryani', 'Slow-sealed saffron basmati rice with tender spiced lamb.', 19.50, '/images/dish_royal_biryani.jpg', False, True, False),
                        ('Dal Makhani', '24-hour simmered black urad lentils finished with cream and butter.', 13.50, '/images/dish_butter_chicken.jpg', True, True, False),
                        ('Butter Garlic Naan', 'Fluffy tandoori flatbread brushed with cultured butter.', 4.00, '/images/dish_naan.jpg', True, True, False),
                        ('Rose Cardamom Lassi', 'Sweet chilled yogurt drink infused with rose water.', 5.00, '/images/cuisine_beverages.svg', True, True, False),
                    ],
                },
            },
        ]

        restaurants_map = {}
        food_items_map = {}
        for spec in rest_specs:
            r = Restaurant(
                owner_id=spec['owner'].id,
                category_id=spec['cat'].id,
                name=spec['name'],
                description=spec['desc'],
                address=spec['address'],
                city=spec['city'],
                phone=spec['phone'],
                image_url=spec['img'],
                banner_url=spec['banner'],
                delivery_time_min=spec['min_t'],
                delivery_time_max=spec['max_t'],
                delivery_fee=spec['fee'],
                min_order_amount=spec['min_ord'],
                price_tier=spec['tier'],
                is_featured=spec['featured'],
                is_open=spec['open'],
                approval_status=spec['status'],
                is_active=True,
                created_at=now - timedelta(days=10),
            )
            db.session.add(r)
            db.session.flush()
            restaurants_map[spec['name']] = r
            food_items_map[spec['name']] = []

            for sort_idx, (cat_name, dishes) in enumerate(spec['menu'].items()):
                fc = FoodCategory(restaurant_id=r.id, name=cat_name, sort_order=sort_idx)
                db.session.add(fc)
                db.session.flush()
                for d_name, d_desc, d_price, d_img, is_veg, is_avail, is_pop in dishes:
                    fi = FoodItem(
                        restaurant_id=r.id,
                        category_id=fc.id,
                        name=d_name,
                        description=d_desc,
                        price=d_price,
                        image_url=d_img,
                        is_veg=is_veg,
                        is_available=is_avail,
                        is_popular=is_pop,
                    )
                    db.session.add(fi)
                    db.session.flush()
                    food_items_map[spec['name']].append(fi)

        # 5. Seed Realistic Orders over the past 6 days + Today
        order_specs = [
            # Delivered orders (eligible for reviews)
            ('Saffron & Copper', customers[0], addresses[0], 'Delivered', 'demo_online', 6, [0, 2, 3], 5, 'Best butter chicken and garlic naan in town! Arrived piping hot.'),
            ('Saffron & Copper', customers[1], addresses[2], 'Delivered', 'cod', 4, [1, 3, 4], 5, 'Hyderabadi biryani is super fragrant and authentic.'),
            ('Napoli Woodfire', customers[0], addresses[0], 'Delivered', 'demo_online', 5, [0, 2], 5, 'Blistered Neapolitan crust and incredible truffle pasta!'),
            ('Napoli Woodfire', customers[2], addresses[3], 'Delivered', 'demo_online', 2, [1, 4], 4, 'Pepperoni Diavola had a great kick. Tiramisu was heavenly.'),
            ('Kurogane Ramen & Sushi', customers[1], addresses[2], 'Delivered', 'demo_online', 5, [0, 2, 3], 5, 'Tonkotsu broth is deeply flavorful and salmon rolls were super fresh.'),
            ('Kurogane Ramen & Sushi', customers[0], addresses[1], 'Delivered', 'cod', 1, [1, 4], 4, 'Loved the spicy miso ramen and gyoza!'),
            ('Brioche & Smash', customers[2], addresses[3], 'Delivered', 'demo_online', 3, [0, 3, 4], 5, 'Crispy smash edges and rosemary fries stayed crunchy.'),
            ('Verdant Harvest Kitchen', customers[0], addresses[1], 'Delivered', 'demo_online', 2, [0, 3], 5, 'Fresh ingredients and generous avocado portions.'),
            ('Taqueria Sol', customers[1], addresses[2], 'Delivered', 'cod', 4, [0, 2], 4, 'Al pastor tacos tasted just like street tacos in Mexico City.'),
            ('Madras Tiffin House', customers[2], addresses[3], 'Delivered', 'demo_online', 3, [0, 4], 5, 'Crispy dosa and authentic filter coffee!'),
            ('Velvet Crumb Patisserie', customers[0], addresses[0], 'Delivered', 'demo_online', 1, [0, 3], 5, 'Warm lava cake + cold brew is my new weekend ritual.'),
            ('Bamboo Dragon Wok', customers[1], addresses[2], 'Delivered', 'cod', 2, [0, 2], 4, 'Great smoky wok flavor on the Schezwan noodles.'),
            # Active / Live orders for tracking & owner dashboard
            ('Saffron & Copper', customers[0], addresses[0], 'Preparing', 'demo_online', 0, [0, 3], None, None),
            ('Napoli Woodfire', customers[0], addresses[0], 'Out for Delivery', 'demo_online', 0, [0, 4], None, None),
            ('Brioche & Smash', customers[1], addresses[2], 'Pending', 'cod', 0, [0, 3], None, None),
            ('Kurogane Ramen & Sushi', customers[2], addresses[3], 'Confirmed', 'demo_online', 0, [0, 2], None, None),
        ]

        for idx, (r_name, cust, addr, status, pay_method, days_ago, item_indices, rating, rev_comment) in enumerate(order_specs, start=1):
            rest = restaurants_map[r_name]
            menu_list = food_items_map[r_name]
            chosen = [menu_list[i] for i in item_indices if i < len(menu_list)]

            subtotal = round(sum(float(fi.price) for fi in chosen), 2)
            delivery_fee = round(float(rest.delivery_fee), 2)
            tax = round(subtotal * 0.08, 2)
            total = round(subtotal + delivery_fee + tax, 2)
            created_ts = now - timedelta(days=days_ago, hours=(idx % 5) + 1)

            order = Order(
                order_number=f"ORD-{created_ts.strftime('%Y%m%d')}-{1000 + idx}",
                customer_id=cust.id,
                restaurant_id=rest.id,
                address_id=addr.id,
                delivery_address_snapshot=addr.formatted(),
                status=status,
                subtotal=subtotal,
                delivery_fee=delivery_fee,
                tax_amount=tax,
                total_amount=total,
                notes='Please include utensils and napkins.' if idx % 2 == 0 else '',
                created_at=created_ts,
                updated_at=created_ts + timedelta(minutes=20),
            )
            db.session.add(order)
            db.session.flush()

            for fi in chosen:
                db.session.add(OrderItem(
                    order_id=order.id,
                    food_item_id=fi.id,
                    item_name_snapshot=fi.name,
                    unit_price=round(float(fi.price), 2),
                    quantity=1,
                    total_price=round(float(fi.price), 2),
                ))

            pay_status = 'paid' if (pay_method == 'demo_online' or status == 'Delivered') else 'pending'
            db.session.add(Payment(
                order_id=order.id,
                payment_method=pay_method,
                payment_status=pay_status,
                transaction_ref=f'DEMO-TXN-{uuid.uuid4().hex[:8].upper()}' if pay_method == 'demo_online' else None,
                amount=total,
                created_at=created_ts,
            ))

            if rating and status == 'Delivered':
                db.session.add(Review(
                    order_id=order.id,
                    customer_id=cust.id,
                    restaurant_id=rest.id,
                    rating=rating,
                    comment=rev_comment,
                    created_at=created_ts + timedelta(hours=2),
                ))

        # 6. Seed Activity Logs
        seed_logs = [
            (admin.id, 'admin', 'platform_initialized', 'system', None, 'Seeded CraveCraft platform with 10 restaurants and demo data'),
            (owners[9].id, 'owner', 'restaurant_registered', 'restaurant', restaurants_map['Spice Route Tandoor'].id, 'Rohan Kapoor registered "Spice Route Tandoor" (pending admin approval)'),
            (customers[0].id, 'customer', 'order_placed', 'order', None, 'Maya Lin placed an order at Saffron & Copper'),
            (customers[0].id, 'customer', 'order_placed', 'order', None, 'Maya Lin placed an order at Napoli Woodfire'),
            (owners[1].id, 'owner', 'order_status_updated', 'restaurant', restaurants_map['Napoli Woodfire'].id, 'Dispatched order for delivery'),
        ]
        for actor_id, role, action, ent_type, ent_id, details in seed_logs:
            db.session.add(ActivityLog(
                actor_id=actor_id,
                actor_role=role,
                action=action,
                entity_type=ent_type,
                entity_id=ent_id,
                details=details,
            ))

        db.session.commit()
        print('Database seeded successfully!')


if __name__ == '__main__':
    seed_database(reset=True)
