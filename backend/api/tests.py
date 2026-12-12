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
