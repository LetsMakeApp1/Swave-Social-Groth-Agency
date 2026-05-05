import sys
import unittest
from unittest.mock import patch, MagicMock

# Create mock requests module and its exception hierarchy
mock_requests = MagicMock()

class MockTimeout(Exception):
    pass

class MockRequestException(Exception):
    pass

mock_requests.exceptions.Timeout = MockTimeout
mock_requests.exceptions.RequestException = MockRequestException

# Mock globally before importing the module under test
sys.modules['requests'] = mock_requests

from backend_test import SWAVEAPITester  # noqa: E402

class TestSWAVEAPITesterRunTest(unittest.TestCase):
    def setUp(self):
        self.tester = SWAVEAPITester(base_url="http://test")

    @patch('backend_test.requests.get')
    def test_run_test_timeout(self, mock_get):
        """Test that run_test correctly handles request timeouts."""
        mock_get.side_effect = mock_requests.exceptions.Timeout("Request timed out")

        success, result = self.tester.run_test("Test Timeout", "GET", "endpoint", 200)

        self.assertFalse(success)
        self.assertEqual(result, {})
        self.assertEqual(self.tester.failed_tests[0]['error'], "Request timeout (30s)")

    @patch('backend_test.requests.post')
    def test_run_test_invalid_json_success(self, mock_post):
        """Test that run_test correctly handles invalid JSON parsing for successful status codes by falling back to text."""
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.side_effect = ValueError("Invalid JSON")
        mock_response.text = "Plain text response"
        mock_post.return_value = mock_response

        success, result = self.tester.run_test("Test Invalid JSON Success", "POST", "endpoint", 200, data={"key": "value"})

        self.assertTrue(success)
        self.assertEqual(result, "Plain text response")

    @patch('backend_test.requests.get')
    def test_run_test_invalid_json_error(self, mock_get):
        """Test that run_test correctly handles invalid JSON parsing for error status codes by falling back to text."""
        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_response.json.side_effect = ValueError("Invalid JSON")
        mock_response.text = "Internal Server Error Text"
        mock_get.return_value = mock_response

        success, result = self.tester.run_test("Test Invalid JSON Error", "GET", "endpoint", 200)

        self.assertFalse(success)
        self.assertEqual(result, {})
        self.assertIn("Expected 200, got 500 - Internal Server Error Text", self.tester.failed_tests[0]['error'])

    @patch('backend_test.requests.get')
    def test_run_test_general_exception(self, mock_get):
        """Test that run_test correctly handles general, unexpected exceptions."""
        mock_get.side_effect = Exception("Connection refused")

        success, result = self.tester.run_test("Test Connection Error", "GET", "endpoint", 200)

        self.assertFalse(success)
        self.assertEqual(result, {})
        self.assertIn("Request error: Connection refused", self.tester.failed_tests[0]['error'])

if __name__ == '__main__':
    unittest.main()
