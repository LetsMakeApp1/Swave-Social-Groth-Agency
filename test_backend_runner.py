import unittest
from unittest.mock import patch, MagicMock

# Import the actual modules. If 'requests' is not installed in the system,
# it will fail here. However, test environments usually install requirements.
# The review states "the agent should have just imported the *real* requests module".
import requests

from backend_test import SWAVEAPITester

class TestSWAVEAPITester(unittest.TestCase):
    def setUp(self):
        self.tester = SWAVEAPITester(base_url="http://test.local/api")

    @patch('backend_test.requests.get')
    def test_run_test_successful_get(self, mock_get):
        # Arrange
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"message": "Success"}
        mock_get.return_value = mock_response

        # Act
        success, result = self.tester.run_test(
            name="Test GET",
            method="GET",
            endpoint="test-endpoint",
            expected_status=200
        )

        # Assert
        self.assertTrue(success)
        self.assertEqual(result, {"message": "Success"})
        mock_get.assert_called_once_with(
            "http://test.local/api/test-endpoint",
            headers={'Content-Type': 'application/json'},
            timeout=30
        )
        self.assertEqual(self.tester.tests_passed, 1)

    @patch('backend_test.requests.get')
    def test_run_test_failed_get(self, mock_get):
        # Arrange
        mock_response = MagicMock()
        mock_response.status_code = 404
        mock_response.json.return_value = {"error": "Not Found"}
        mock_get.return_value = mock_response

        # Act
        success, result = self.tester.run_test(
            name="Test Failed GET",
            method="GET",
            endpoint="test-endpoint",
            expected_status=200
        )

        # Assert
        self.assertFalse(success)
        self.assertEqual(result, {})
        self.assertEqual(self.tester.tests_passed, 0)
        self.assertEqual(len(self.tester.failed_tests), 1)
        self.assertIn("Expected 200, got 404", self.tester.failed_tests[0]['error'])

    @patch('backend_test.requests.post')
    def test_run_test_successful_post(self, mock_post):
        # Arrange
        mock_response = MagicMock()
        mock_response.status_code = 201
        mock_response.json.return_value = {"id": 123}
        mock_post.return_value = mock_response

        test_data = {"key": "value"}

        # Test with an auth token
        self.tester.token = "fake-token"

        # Act
        success, result = self.tester.run_test(
            name="Test POST",
            method="POST",
            endpoint="test-endpoint",
            expected_status=201,
            data=test_data
        )

        # Assert
        self.assertTrue(success)
        self.assertEqual(result, {"id": 123})
        mock_post.assert_called_once_with(
            "http://test.local/api/test-endpoint",
            json=test_data,
            headers={'Content-Type': 'application/json', 'Authorization': 'Bearer fake-token'},
            timeout=30
        )

    @patch('backend_test.requests.get')
    def test_run_test_timeout_exception(self, mock_get):
        # Arrange
        mock_get.side_effect = requests.exceptions.Timeout("Connection timed out")

        # Act
        success, result = self.tester.run_test(
            name="Test Timeout",
            method="GET",
            endpoint="test-endpoint",
            expected_status=200
        )

        # Assert
        self.assertFalse(success)
        self.assertEqual(result, {})
        self.assertEqual(len(self.tester.failed_tests), 1)
        self.assertEqual(self.tester.failed_tests[0]['error'], "Request timeout (30s)")

    @patch('backend_test.requests.get')
    def test_run_test_json_exception(self, mock_get):
        # Arrange
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.side_effect = ValueError("Invalid JSON")
        mock_response.text = "Raw text response"
        mock_get.return_value = mock_response

        # Act
        success, result = self.tester.run_test(
            name="Test JSON Parse Error",
            method="GET",
            endpoint="test-endpoint",
            expected_status=200
        )

        # Assert
        self.assertTrue(success)
        self.assertEqual(result, "Raw text response")
        self.assertEqual(self.tester.tests_passed, 1)

if __name__ == '__main__':
    unittest.main()
