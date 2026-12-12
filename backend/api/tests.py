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
