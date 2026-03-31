import unittest
from unittest.mock import patch, MagicMock
import sys
import json

class RequestException(Exception):
    pass
class Timeout(RequestException):
    pass

class MockExceptions:
    RequestException = RequestException
    Timeout = Timeout

mock_requests = MagicMock()
mock_requests.exceptions = MockExceptions()
sys.modules['requests'] = mock_requests

import backend_test

class TestSWAVEAPITester(unittest.TestCase):
    def setUp(self):
        self.tester = backend_test.SWAVEAPITester()

    def test_non_json_error_response(self):
        """Test handling of non-200 responses with non-JSON content"""
        # Setup mock response
        mock_response = MagicMock()
        mock_response.status_code = 502
        # Mock .json() to raise an exception
        mock_response.json.side_effect = ValueError("No JSON object could be decoded")
        # Provide text response that should be captured
        mock_response.text = "<html><body>502 Bad Gateway</body></html>"

        # Use our globally patched mock_requests
        mock_requests.get.return_value = mock_response
        mock_requests.get.side_effect = None

        # Call the method
        success, result = self.tester.run_test("Test Error Case", "GET", "bad-endpoint", 200)

        # Verify
        self.assertFalse(success)
        self.assertEqual(result, {})

        # Check if the right error message was logged
        self.assertTrue(len(self.tester.failed_tests) > 0)
        last_error = self.tester.failed_tests[-1]

        # The error string expected should be "Expected 200, got 502 - <html><body>502 Bad Gateway</body></html>"
        self.assertIn("Expected 200, got 502", last_error["error"])
        self.assertIn("<html><body>502 Bad Gateway</body></html>", last_error["error"])

    def test_timeout_exception(self):
        """Test handling of a requests.exceptions.Timeout"""

        # Setup mock to raise timeout
        mock_requests.get.side_effect = mock_requests.exceptions.Timeout("Connection timed out")

        # Call the method
        success, result = self.tester.run_test("Test Timeout", "GET", "slow-endpoint", 200)

        # Verify
        self.assertFalse(success)
        self.assertEqual(result, {})

        # Verify the correct log
        self.assertTrue(len(self.tester.failed_tests) > 0)
        last_error = self.tester.failed_tests[-1]
        self.assertIn("Request timeout (30s)", last_error["error"])

    def test_general_exception(self):
        """Test handling of a general exception during request"""
        # Setup mock to raise generic exception
        mock_requests.get.side_effect = ConnectionError("Failed to establish a new connection")

        # Call the method
        success, result = self.tester.run_test("Test Connection Error", "GET", "broken-endpoint", 200)

        # Verify
        self.assertFalse(success)
        self.assertEqual(result, {})

        # Verify the correct log
        self.assertTrue(len(self.tester.failed_tests) > 0)
        last_error = self.tester.failed_tests[-1]
        self.assertIn("Request error: Failed to establish a new connection", last_error["error"])

    def test_success_non_json_response(self):
        """Test handling of success response but non-JSON content"""
        # Setup mock response
        mock_response = MagicMock()
        mock_response.status_code = 200
        # Mock .json() to raise an exception
        mock_response.json.side_effect = ValueError("No JSON object could be decoded")
        # Provide text response that should be captured
        mock_response.text = "Success, but plain text"

        mock_requests.get.return_value = mock_response
        mock_requests.get.side_effect = None

        # Call the method
        success, result = self.tester.run_test("Test Plain Text Success", "GET", "plain-text-endpoint", 200)

        # Verify that it falls back to returning the text
        self.assertTrue(success)
        self.assertEqual(result, "Success, but plain text")

if __name__ == '__main__':
    unittest.main()
