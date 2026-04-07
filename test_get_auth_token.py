import unittest
from unittest.mock import patch, MagicMock

from test_phase2_endpoints import get_auth_token, TEST_EMAIL, TEST_PASSWORD, BASE_URL

class TestGetAuthToken(unittest.TestCase):

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_successful_login(self, mock_post):
        # Setup mock response for successful login
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {'access_token': 'test_token_123'}
        mock_post.return_value = mock_response

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertEqual(token, 'test_token_123')
        mock_post.assert_called_once_with(f"{BASE_URL}/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_failed_login_successful_register(self, mock_post):
        # Setup mock responses
        # First call (login) returns 401
        login_response = MagicMock()
        login_response.status_code = 401

        # Second call (register) returns 200
        register_response = MagicMock()
        register_response.status_code = 200
        register_response.json.return_value = {'access_token': 'new_token_456'}

        mock_post.side_effect = [login_response, register_response]

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertEqual(token, 'new_token_456')
        self.assertEqual(mock_post.call_count, 2)
        mock_post.assert_any_call(f"{BASE_URL}/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        mock_post.assert_any_call(f"{BASE_URL}/auth/register", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "business_name": "Test SWAVE Client",
            "phone": "+1234567890"
        })

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_invalid_credentials_both_fail(self, mock_post):
        # Setup mock responses for both login and register failing
        login_response = MagicMock()
        login_response.status_code = 401

        register_response = MagicMock()
        register_response.status_code = 400

        mock_post.side_effect = [login_response, register_response]

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertIsNone(token)
        self.assertEqual(mock_post.call_count, 2)

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_exception_handling(self, mock_post):
        # Setup mock to raise an exception
        mock_post.side_effect = Exception("Connection error")

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertIsNone(token)
        mock_post.assert_called_once()

if __name__ == '__main__':
    unittest.main()
