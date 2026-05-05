import unittest
from unittest.mock import patch, MagicMock

# We must import test_phase2_endpoints, but since requests might not be installed in the local CI environment,
# we should mock requests during the import if it fails.
import sys
try:
    import requests
except ImportError:
    sys.modules['requests'] = MagicMock()

from test_phase2_endpoints import get_auth_token, TEST_EMAIL, TEST_PASSWORD, BASE_URL

class TestGetAuthToken(unittest.TestCase):
    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_login_success(self, mock_post):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {'access_token': 'fake_token'}
        mock_post.return_value = mock_response

        token = get_auth_token()

        self.assertEqual(token, 'fake_token')
        mock_post.assert_called_once_with(
            f"{BASE_URL}/auth/login",
            json={"email": TEST_EMAIL, "password": TEST_PASSWORD}
        )

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_register_success(self, mock_post):
        mock_login_response = MagicMock()
        mock_login_response.status_code = 401

        mock_register_response = MagicMock()
        mock_register_response.status_code = 200
        mock_register_response.json.return_value = {'access_token': 'new_fake_token'}

        mock_post.side_effect = [mock_login_response, mock_register_response]

        token = get_auth_token()

        self.assertEqual(token, 'new_fake_token')
        self.assertEqual(mock_post.call_count, 2)
        mock_post.assert_any_call(
            f"{BASE_URL}/auth/register",
            json={
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD,
                "business_name": "Test SWAVE Client",
                "phone": "+1234567890"
            }
        )

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_failure(self, mock_post):
        mock_login_response = MagicMock()
        mock_login_response.status_code = 401

        mock_register_response = MagicMock()
        mock_register_response.status_code = 400

        mock_post.side_effect = [mock_login_response, mock_register_response]

        token = get_auth_token()

        self.assertIsNone(token)
        self.assertEqual(mock_post.call_count, 2)

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_exception(self, mock_post):
        mock_post.side_effect = Exception("Network Error")

        token = get_auth_token()

        self.assertIsNone(token)
        self.assertEqual(mock_post.call_count, 1)

if __name__ == '__main__':
    unittest.main()
