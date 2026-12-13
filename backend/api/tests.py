from django.test import TestCase

# Create your tests here.

from django.test import TestCase

class HelloAPITest(TestCase):

    def test_hello_api_returns_message(self):
        response = self.client.get('/api/hello/')

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            {"message": "Hello from Django!"}
        )


from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status


class RegisterAPITest(APITestCase):

    register_url = '/api/auth/register/'

    def test_register_user_successfully(self):
        data = {
            'username': 'atik',
            'email': 'atik@example.com',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.register_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.count(), 1)

        user = User.objects.get(username='atik')

        self.assertEqual(user.email, 'atik@example.com')
        self.assertTrue(user.check_password('StrongPass123!'))

        # Password must never be returned in the response.
        self.assertNotIn('password', response.data)

    def test_register_duplicate_username(self):
        User.objects.create_user(
            username='atik',
            email='old@example.com',
            password='StrongPass123!'
        )

        data = {
            'username': 'atik',
            'email': 'new@example.com',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.register_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 1)

    def test_register_duplicate_email(self):
        User.objects.create_user(
            username='existing',
            email='atik@example.com',
            password='StrongPass123!'
        )

        data = {
            'username': 'newuser',
            'email': 'atik@example.com',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.register_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 1)

    def test_register_without_required_fields(self):
        data = {
            'username': 'atik'
        }

        response = self.client.post(
            self.register_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 0)

    def test_register_with_short_password(self):
        data = {
            'username': 'atik',
            'email': 'atik@example.com',
            'password': '123'
        }

        response = self.client.post(
            self.register_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 0)


from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from rest_framework_simplejwt.tokens import AccessToken


class LoginAPITest(APITestCase):

    login_url = '/api/auth/login/'

    def setUp(self):
        self.user = User.objects.create_user(
            username='atik',
            email='atik@example.com',
            password='StrongPass123!'
        )

    def test_login_successfully_returns_jwt_tokens(self):
        data = {
            'username': 'atik',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_access_token_contains_correct_user_id(self):
        data = {
            'username': 'atik',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        access_token = AccessToken(response.data['access'])

        self.assertEqual(
            int(access_token['user_id']),
            self.user.id
        )

    def test_login_with_wrong_password(self):
        data = {
            'username': 'atik',
            'password': 'WrongPassword123!'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_login_with_nonexistent_username(self):
        data = {
            'username': 'unknown',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_login_with_missing_password(self):
        data = {
            'username': 'atik'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_inactive_user_cannot_login(self):
        self.user.is_active = False
        self.user.save()

        data = {
            'username': 'atik',
            'password': 'StrongPass123!'
        }

        response = self.client.post(
            self.login_url,
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

from .models import Event

class EventCreateAPITest(APITestCase):
    event_url = '/api/events/'

    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin',
            password='AdminPass123!',
            is_staff=True
        )

        self.customer = User.objects.create_user(
            username='customer',
            password='CustomerPass123!'
        )

        self.event_data = {
            'event_code': 'EVT001',
            'name': 'Tech Conference 2027',
            'venue': 'Ahmedabad Convention Centre',
            'category': 'conference',
            'date_time': '2027-06-15T10:00:00Z',
            'ticket_price': '1500.00',
            'total_seats': 500
        }

    def test_admin_can_create_event(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.event_url,
            self.event_data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Event.objects.count(), 1)

        event = Event.objects.get(event_code='EVT001')

        self.assertEqual(event.name, 'Tech Conference 2027')
        self.assertEqual(event.total_seats, 500)
        self.assertEqual(event.available_seats, 500)

    def test_customer_cannot_create_event(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.event_url,
            self.event_data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(Event.objects.count(), 0)

    def test_unauthenticated_user_cannot_create_event(self):
        response = self.client.post(
            self.event_url,
            self.event_data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(Event.objects.count(), 0)

    def test_event_with_duplicate_event_code_cannot_be_created(self):
        Event.objects.create(
            **self.event_data,
            available_seats=500
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.event_url,
            self.event_data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Event.objects.count(), 1)

    def test_event_with_invalid_data_cannot_be_created(self):
        self.client.force_authenticate(user=self.admin)

        invalid_data = self.event_data.copy()
        invalid_data['name'] = ''
        invalid_data['total_seats'] = 0

        response = self.client.post(
            self.event_url,
            invalid_data,
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Event.objects.count(), 0)

from django.utils import timezone
from datetime import timedelta

class EventListAPITest(APITestCase):
    event_url = '/api/events/'

    def setUp(self):
        self.customer = User.objects.create_user(
            username='customer',
            password='CustomerPass123!'
        )

        self.admin = User.objects.create_user(
            username='admin',
            password='AdminPass123!',
            is_staff=True
        )

        self.upcoming_event = Event.objects.create(
            event_code='EVT101',
            name='Python Conference',
            venue='Ahmedabad',
            category='conference',
            date_time=timezone.now() + timedelta(days=10),
            ticket_price='1000.00',
            total_seats=500,
            available_seats=500
        )

        self.past_event = Event.objects.create(
            event_code='EVT102',
            name='Old Music Concert',
            venue='Surat',
            category='concert',
            date_time=timezone.now() - timedelta(days=5),
            ticket_price='500.00',
            total_seats=200,
            available_seats=100
        )

    def test_authenticated_customer_can_view_upcoming_events(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get(self.event_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['event_code'], 'EVT101')

    def test_past_events_are_not_returned(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get(self.event_url)

        event_codes = [
            event['event_code'] for event in response.data
        ]

        self.assertNotIn('EVT102', event_codes)

    def test_events_are_ordered_by_date_time(self):
        later_event = Event.objects.create(
            event_code='EVT103',
            name='Later Conference',
            venue='Vadodara',
            category='conference',
            date_time=timezone.now() + timedelta(days=20),
            ticket_price='1500.00',
            total_seats=300,
            available_seats=300
        )

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(self.event_url)

        event_codes = [
            event['event_code'] for event in response.data
        ]

        self.assertEqual(event_codes, ['EVT101', 'EVT103'])

    def test_admin_can_view_upcoming_events(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.event_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_unauthenticated_user_cannot_view_events(self):
        response = self.client.get(self.event_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )


class EventSearchAPITest(APITestCase):
    search_url = '/api/events/search/'

    def setUp(self):
        self.customer = User.objects.create_user(
            username='customer',
            password='CustomerPass123!'
        )

        today = timezone.now()

        self.event1 = Event.objects.create(
            event_code='EVT201',
            name='Python Developer Conference',
            venue='Ahmedabad Convention Centre',
            category='conference',
            date_time=today + timedelta(days=10),
            ticket_price='1000.00',
            total_seats=500,
            available_seats=500
        )

        self.event2 = Event.objects.create(
            event_code='EVT202',
            name='Rock Music Festival',
            venue='Surat Stadium',
            category='concert',
            date_time=today + timedelta(days=20),
            ticket_price='2000.00',
            total_seats=1000,
            available_seats=800
        )

        self.event3 = Event.objects.create(
            event_code='EVT203',
            name='Python Workshop',
            venue='Ahmedabad University',
            category='conference',
            date_time=today + timedelta(days=30),
            ticket_price='500.00',
            total_seats=100,
            available_seats=90
        )

        self.past_event = Event.objects.create(
            event_code='EVT204',
            name='Python Old Conference',
            venue='Ahmedabad',
            category='conference',
            date_time=today - timedelta(days=5),
            ticket_price='800.00',
            total_seats=200,
            available_seats=0
        )

        self.client.force_authenticate(user=self.customer)

    def get_event_codes(self, response):
        return [event['event_code'] for event in response.data]

    def test_search_events_by_name(self):
        response = self.client.get(
            self.search_url,
            {'name': 'python'}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT201', 'EVT203']
        )

    def test_search_events_by_venue(self):
        response = self.client.get(
            self.search_url,
            {'venue': 'stadium'}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT202']
        )

    def test_search_events_by_category(self):
        response = self.client.get(
            self.search_url,
            {'category': 'concert'}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT202']
        )

    def test_search_events_by_date_range(self):
        start_date = (
            timezone.localdate() + timedelta(days=5)
        ).isoformat()

        end_date = (
            timezone.localdate() + timedelta(days=25)
        ).isoformat()

        response = self.client.get(
            self.search_url,
            {
                'start_date': start_date,
                'end_date': end_date
            }
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT201', 'EVT202']
        )

    def test_search_events_by_price_range(self):
        response = self.client.get(
            self.search_url,
            {
                'min_price': '500',
                'max_price': '1500'
            }
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT201', 'EVT203']
        )

    def test_search_events_with_multiple_filters(self):
        response = self.client.get(
            self.search_url,
            {
                'name': 'python',
                'venue': 'ahmedabad',
                'category': 'conference',
                'min_price': '400',
                'max_price': '1200'
            }
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.get_event_codes(response),
            ['EVT201', 'EVT203']
        )

    def test_past_events_are_not_returned(self):
        response = self.client.get(
            self.search_url,
            {'name': 'python'}
        )

        self.assertNotIn(
            'EVT204',
            self.get_event_codes(response)
        )

    def test_unauthenticated_user_cannot_search_events(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.search_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )


class EventUpdateAPITest(APITestCase):
    update_url = None

    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="AdminPass123!"
        )

        self.customer = User.objects.create_user(
            username="customer",
            email="customer@example.com",
            password="CustomerPass123!"
        )

        self.event = Event.objects.create(
            event_code="EVT301",
            name="Original Concert",
            venue="Ahmedabad Stadium",
            category="concert",
            date_time=timezone.now() + timedelta(days=30),
            ticket_price="1000.00",
            total_seats=500,
            available_seats=400
        )

        self.update_url = f"/api/events/{self.event.id}/"

        self.valid_data = {
            "event_code": "EVT301",
            "name": "Updated Concert",
            "venue": "New Ahmedabad Stadium",
            "category": "concert",
            "date_time": (
                timezone.now() + timedelta(days=45)
            ).isoformat(),
            "ticket_price": "1500.00",
            "total_seats": 600
        }

    def test_admin_can_update_event(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.put(
            self.update_url,
            self.valid_data,
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.event.refresh_from_db()

        self.assertEqual(self.event.name, "Updated Concert")
        self.assertEqual(self.event.venue, "New Ahmedabad Stadium")
        self.assertEqual(self.event.ticket_price, 1500)
        self.assertEqual(self.event.total_seats, 600)

    def test_available_seats_are_adjusted_when_total_seats_increase(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.put(
            self.update_url,
            self.valid_data,
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.event.refresh_from_db()

        # Initially 500 total, 400 available.
        # 100 seats were booked.
        # New capacity is 600, so available seats become 500.
        self.assertEqual(self.event.available_seats, 500)

    def test_customer_cannot_update_event(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.put(
            self.update_url,
            self.valid_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_unauthenticated_user_cannot_update_event(self):
        response = self.client.put(
            self.update_url,
            self.valid_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_update_nonexistent_event_returns_404(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.put(
            "/api/events/99999/",
            self.valid_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    def test_invalid_event_data_is_rejected(self):
        self.client.force_authenticate(user=self.admin)

        invalid_data = self.valid_data.copy()
        invalid_data["ticket_price"] = "-100"

        response = self.client.put(
            self.update_url,
            invalid_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_total_seats_cannot_be_less_than_already_booked_seats(self):
        self.client.force_authenticate(user=self.admin)

        invalid_data = self.valid_data.copy()
        invalid_data["total_seats"] = 50

        response = self.client.put(
            self.update_url,
            invalid_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from .models import Event, Booking


class EventDeleteAPITest(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="admin",
            password="adminpass123",
            is_staff=True
        )

        self.customer = User.objects.create_user(
            username="customer",
            password="customerpass123"
        )

        self.event = Event.objects.create(
            event_code="EVT-DELETE-001",
            name="Test Concert",
            venue="Ahmedabad",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price=500,
            total_seats=500,
            available_seats=500
        )

        self.url = f"/api/events/{self.event.id}/"

    def test_admin_can_delete_event(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Event.objects.filter(id=self.event.id).exists())

    def test_customer_cannot_delete_event(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Event.objects.filter(id=self.event.id).exists())

    def test_unauthenticated_user_cannot_delete_event(self):
        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertTrue(Event.objects.filter(id=self.event.id).exists())

    def test_delete_nonexistent_event_returns_404(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete("/api/events/99999/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_cannot_delete_event_with_bookings(self):
        self.client.force_authenticate(user=self.admin)

        Booking.objects.create(
            user=self.customer,
            event=self.event,
            tickets=2,
            total_price=1000,
            status="confirmed"
        )

        response = self.client.delete(self.url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Event.objects.filter(id=self.event.id).exists())

from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from .models import Event, Booking


class EventBookingAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="customer",
            password="customerpass123"
        )

        self.event = Event.objects.create(
            event_code="EVT-BOOK-001",
            name="Test Concert",
            venue="Ahmedabad",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price=500,
            total_seats=100,
            available_seats=100
        )

        self.url = f"/api/events/{self.event.id}/book/"

    def test_authenticated_user_can_book_tickets(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"tickets": 2},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["tickets"], 2)
        self.assertEqual(float(response.data["total_price"]), 1000.0)

        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 98)

        booking = Booking.objects.get(id=response.data["id"])
        self.assertEqual(booking.user, self.user)
        self.assertEqual(booking.event, self.event)

    def test_user_cannot_book_without_authentication(self):
        response = self.client.post(
            self.url,
            {"tickets": 2},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(Booking.objects.count(), 0)

    def test_booking_requires_at_least_one_ticket(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"tickets": 0},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 100)

    def test_booking_rejects_negative_ticket_quantity(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"tickets": -2},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 100)

    def test_user_cannot_book_more_than_available_seats(self):
        self.client.force_authenticate(user=self.user)

        self.event.available_seats = 1
        self.event.save()

        response = self.client.post(
            self.url,
            {"tickets": 2},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 0)

        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 1)

    def test_user_cannot_book_past_event(self):
        self.client.force_authenticate(user=self.user)

        self.event.date_time = timezone.now() - timedelta(days=1)
        self.event.save()

        response = self.client.post(
            self.url,
            {"tickets": 2},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 0)

        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 100)

    def test_booking_rejects_missing_ticket_quantity(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 0)

    def test_booking_rejects_non_integer_ticket_quantity(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"tickets": "two"},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 0)

from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status

from .models import Event

class AddSeatsAPITest(APITestCase):

    def setUp(self):
        self.admin = User.objects.create_user(
            username="admin",
            password="admin123",
            is_staff=True
        )

        self.customer = User.objects.create_user(
            username="customer",
            password="customer123"
        )

        self.event = Event.objects.create(
            event_code="EVT-SEATS-001",
            name="Test Concert",
            venue="Ahmedabad",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price=500,
            total_seats=100,
            available_seats=10
        )

        self.url = f"/api/events/{self.event.id}/add-seats/"

    def test_admin_can_add_seats(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {"seats": 50},
            format="json"
        )

        self.event.refresh_from_db()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.event.total_seats, 150)
        self.assertEqual(self.event.available_seats, 60)

        self.assertEqual(response.data["total_seats"], 150)
        self.assertEqual(response.data["available_seats"], 60)

    def test_adding_seats_preserves_already_booked_seats(self):
        self.client.force_authenticate(user=self.admin)

        self.client.post(
            self.url,
            {"seats": 25},
            format="json"
        )

        self.event.refresh_from_db()

        # Initially 90 seats were already booked.
        self.assertEqual(
            self.event.total_seats - self.event.available_seats,
            90
        )

        self.assertEqual(self.event.total_seats, 125)
        self.assertEqual(self.event.available_seats, 35)

    def test_customer_cannot_add_seats(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.url,
            {"seats": 50},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_cannot_add_seats(self):
        response = self.client.post(
            self.url,
            {"seats": 50},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_zero_seats_are_rejected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {"seats": 0},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_negative_seats_are_rejected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {"seats": -10},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_missing_seats_field_is_rejected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_integer_seats_are_rejected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {"seats": "fifty"},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_boolean_seats_are_rejected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.url,
            {"seats": True},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_nonexistent_event_returns_404(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/events/99999/add-seats/",
            {"seats": 50},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

class MyBookingsAPITest(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="booking_user",
            password="test123"
        )

        self.other_user = User.objects.create_user(
            username="other_user",
            password="test123"
        )

        self.event = Event.objects.create(
            event_code="EVT-MYBOOK-001",
            name="Test Concert",
            venue="Ahmedabad",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price=500,
            total_seats=100,
            available_seats=90
        )

        self.booking = Booking.objects.create(
            user=self.user,
            event=self.event,
            tickets=2,
            total_price=1000,
            status="confirmed"
        )

        self.other_booking = Booking.objects.create(
            user=self.other_user,
            event=self.event,
            tickets=3,
            total_price=1500,
            status="confirmed"
        )

        self.url = "/api/bookings/me/"

    def test_user_can_view_their_bookings(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

        booking = response.data[0]

        self.assertEqual(booking["id"], self.booking.id)
        self.assertEqual(booking["event_id"], self.event.id)
        self.assertEqual(booking["event_name"], "Test Concert")
        self.assertEqual(booking["tickets"], 2)
        self.assertEqual(booking["total_price"], "1000.00")
        self.assertEqual(booking["status"], "confirmed")

    def test_user_cannot_view_other_users_bookings(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        booking_ids = [booking["id"] for booking in response.data]

        self.assertIn(self.booking.id, booking_ids)
        self.assertNotIn(self.other_booking.id, booking_ids)

    def test_unauthenticated_user_cannot_view_bookings(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_user_with_no_bookings_gets_empty_list(self):
        new_user = User.objects.create_user(
            username="new_user",
            password="test123"
        )

        self.client.force_authenticate(user=new_user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_booking_response_contains_event_details(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        booking = response.data[0]

        self.assertEqual(booking["event_venue"], "Ahmedabad")
        self.assertEqual(booking["event_category"], "concert")
        self.assertIn("event_date_time", booking)
        self.assertIn("booking_date", booking)

class CancelBookingAPITest(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="booking_owner",
            password="test123"
        )

        self.other_user = User.objects.create_user(
            username="other_user",
            password="test123"
        )

        self.event = Event.objects.create(
            event_code="EVT-CANCEL-001",
            name="Test Concert",
            venue="Ahmedabad",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price=500,
            total_seats=10,
            available_seats=8
        )

        self.booking = Booking.objects.create(
            user=self.user,
            event=self.event,
            tickets=2,
            total_price=1000,
            status="confirmed"
        )

        self.url = f"/api/bookings/{self.booking.id}/cancel/"

    def test_user_can_cancel_their_own_booking(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(self.url)

        self.booking.refresh_from_db()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.booking.status, "cancelled")
        self.assertEqual(response.data["booking"]["status"], "cancelled")

    def test_cancellation_restores_available_seats(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(self.url)

        self.event.refresh_from_db()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.event.available_seats, 10)
        self.assertEqual(response.data["available_seats"], 10)

    def test_another_user_cannot_cancel_the_booking(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.post(self.url)

        self.booking.refresh_from_db()
        self.event.refresh_from_db()

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )
        self.assertEqual(self.booking.status, "confirmed")
        self.assertEqual(self.event.available_seats, 8)

    def test_unauthenticated_user_cannot_cancel_booking(self):
        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_already_cancelled_booking_cannot_be_cancelled_again(self):
        self.booking.status = "cancelled"
        self.booking.save()

        self.client.force_authenticate(user=self.user)

        response = self.client.post(self.url)

        self.event.refresh_from_db()

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        # Seats must not be restored a second time.
        self.assertEqual(self.event.available_seats, 8)

    def test_booking_cannot_be_cancelled_after_event_starts(self):
        self.event.date_time = timezone.now() - timedelta(minutes=1)
        self.event.save()

        self.client.force_authenticate(user=self.user)

        response = self.client.post(self.url)

        self.booking.refresh_from_db()
        self.event.refresh_from_db()

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )
        self.assertEqual(self.booking.status, "confirmed")
        self.assertEqual(self.event.available_seats, 8)

    def test_nonexistent_booking_returns_404(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post("/api/bookings/99999/cancel/")

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )