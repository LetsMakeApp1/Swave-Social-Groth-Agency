import unittest
from unittest.mock import patch, MagicMock
from test_phase2_endpoints import get_auth_token, test_phase2_endpoints

class TestPhase2Endpoints(unittest.TestCase):

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_login_success(self, mock_post):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {'access_token': 'test_token'}
        mock_post.return_value = mock_response

        token = get_auth_token()
        self.assertEqual(token, 'test_token')
        mock_post.assert_called_once()
        self.assertTrue(mock_post.call_args[0][0].endswith('/auth/login'))

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_register_success(self, mock_post):
        mock_login_response = MagicMock()
        mock_login_response.status_code = 401

        mock_register_response = MagicMock()
        mock_register_response.status_code = 200
        mock_register_response.json.return_value = {'access_token': 'register_token'}

        mock_post.side_effect = [mock_login_response, mock_register_response]

        token = get_auth_token()
        self.assertEqual(token, 'register_token')
        self.assertEqual(mock_post.call_count, 2)
        self.assertTrue(mock_post.call_args_list[0][0][0].endswith('/auth/login'))
        self.assertTrue(mock_post.call_args_list[1][0][0].endswith('/auth/register'))

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_failure(self, mock_post):
        mock_response = MagicMock()
        mock_response.status_code = 401
        mock_post.return_value = mock_response

        token = get_auth_token()
        self.assertIsNone(token)

    @patch('test_phase2_endpoints.requests.post')
    def test_get_auth_token_exception(self, mock_post):
        mock_post.side_effect = Exception("Network error")

        token = get_auth_token()
        self.assertIsNone(token)

    @patch('test_phase2_endpoints.get_auth_token')
    def test_phase2_endpoints_no_token(self, mock_get_auth_token):
        mock_get_auth_token.return_value = None
        result = test_phase2_endpoints()
        self.assertFalse(result)

    @patch('test_phase2_endpoints.requests.post')
    @patch('test_phase2_endpoints.requests.get')
    @patch('test_phase2_endpoints.get_auth_token')
    def test_phase2_endpoints_success(self, mock_get_auth_token, mock_get, mock_post):
        mock_get_auth_token.return_value = 'test_token'

        mock_get_response = MagicMock()
        mock_get_response.status_code = 200
        mock_get_response.json.return_value = {'data': 'test'}
        mock_get.return_value = mock_get_response

        mock_post_response = MagicMock()
        mock_post_response.status_code = 200
        mock_post_response.json.return_value = {'success': True}
        mock_post.return_value = mock_post_response

        result = test_phase2_endpoints()
        self.assertTrue(result)
        self.assertEqual(mock_get.call_count, 5) # 5 GET endpoints
        self.assertEqual(mock_post.call_count, 1) # 1 POST support message

    @patch('test_phase2_endpoints.requests.post')
    @patch('test_phase2_endpoints.requests.get')
    @patch('test_phase2_endpoints.get_auth_token')
    def test_phase2_endpoints_failure(self, mock_get_auth_token, mock_get, mock_post):
        mock_get_auth_token.return_value = 'test_token'

        mock_get_response = MagicMock()
        mock_get_response.status_code = 500
        mock_get_response.text = 'Internal Server Error'
        mock_get.return_value = mock_get_response

        mock_post_response = MagicMock()
        mock_post_response.status_code = 400
        mock_post_response.text = 'Bad Request'
        mock_post.return_value = mock_post_response

        result = test_phase2_endpoints()
        self.assertFalse(result)

    @patch('test_phase2_endpoints.requests.post')
    @patch('test_phase2_endpoints.requests.get')
    @patch('test_phase2_endpoints.get_auth_token')
    def test_phase2_endpoints_exception(self, mock_get_auth_token, mock_get, mock_post):
        mock_get_auth_token.return_value = 'test_token'

        mock_get.side_effect = Exception("Connection Timeout")
        mock_post.side_effect = Exception("Connection Timeout")

        result = test_phase2_endpoints()
        self.assertFalse(result)

if __name__ == '__main__':
    unittest.main()
