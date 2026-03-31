import sys
import io
import unittest
from unittest.mock import MagicMock, patch, call

# We must ensure that requests is available, but we don't want to globally mock it
# for other tests if it happens to be installed. We'll only mock it if it's not present.
try:
    import requests
except ImportError:
    # If not installed, mock it for this specific module only
    sys.modules['requests'] = MagicMock()

from test_phase2_endpoints import get_auth_token, TEST_EMAIL, TEST_PASSWORD, BASE_URL

class TestGetAuthToken(unittest.TestCase):
    @patch('test_phase2_endpoints.requests.post')
    def test_login_success(self, mock_post):
        """Test successful login returns access token"""
        # Set up mock response for successful login
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {'access_token': 'test_token_123'}
        mock_post.return_value = mock_response

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertEqual(token, 'test_token_123')
        mock_post.assert_called_once_with(
            f"{BASE_URL}/auth/login",
            json={"email": TEST_EMAIL, "password": TEST_PASSWORD}
        )

    @patch('test_phase2_endpoints.requests.post')
    def test_login_fail_register_success(self, mock_post):
        """Test fallback to registration when login fails (e.g., 401)"""
        # Mock login response (failure)
        mock_login_response = MagicMock()
        mock_login_response.status_code = 401

        # Mock register response (success)
        mock_register_response = MagicMock()
        mock_register_response.status_code = 200
        mock_register_response.json.return_value = {'access_token': 'new_token_456'}

        # Configure side effect to return login response first, then register response
        mock_post.side_effect = [mock_login_response, mock_register_response]

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertEqual(token, 'new_token_456')
        self.assertEqual(mock_post.call_count, 2)

        # Verify both endpoints were called correctly
        expected_calls = [
            call(f"{BASE_URL}/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD}),
            call(f"{BASE_URL}/auth/register", json={
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD,
                "business_name": "Test SWAVE Client",
                "phone": "+1234567890"
            })
        ]
        mock_post.assert_has_calls(expected_calls)

    @patch('test_phase2_endpoints.requests.post')
    def test_login_fail_register_fail(self, mock_post):
        """Test returning None when both login and registration fail"""
        # Mock login response (failure)
        mock_login_response = MagicMock()
        mock_login_response.status_code = 401

        # Mock register response (failure)
        mock_register_response = MagicMock()
        mock_register_response.status_code = 400

        mock_post.side_effect = [mock_login_response, mock_register_response]

        # Call function
        token = get_auth_token()

        # Assertions
        self.assertIsNone(token)
        self.assertEqual(mock_post.call_count, 2)

    @patch('test_phase2_endpoints.requests.post')
    def test_network_exception(self, mock_post):
        """Test exception handling during requests"""
        mock_post.side_effect = Exception("Connection Refused")

        # Redirect stdout to avoid printing during tests
        captured_output = io.StringIO()
        import sys as _sys
        _sys.stdout = captured_output

        try:
            token = get_auth_token()
        finally:
            _sys.stdout = _sys.__stdout__

        # Assertions
        self.assertIsNone(token)
        self.assertIn("Auth error: Connection Refused", captured_output.getvalue())

if __name__ == '__main__':
    unittest.main()
