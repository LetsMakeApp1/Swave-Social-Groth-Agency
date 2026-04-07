import unittest
from unittest.mock import patch, MagicMock

import backend_test

class TestSWAVEAPITester(unittest.TestCase):
    def setUp(self):
        self.tester = backend_test.SWAVEAPITester()

    @patch('backend_test.requests')
    def test_run_test_invalid_json_response(self, mock_requests_mod):
        # Setup mock to return a non-JSON string with a 400 status code
        mock_response = MagicMock()
        mock_response.status_code = 400
        mock_response.json.side_effect = ValueError("No JSON object could be decoded")
        mock_response.text = "Error: Invalid request format"

        # Configure requests.get to return our mock response
        mock_requests_mod.get.return_value = mock_response

        # Execute
        success, result = self.tester.run_test("Test Invalid JSON", "GET", "test/endpoint", 200)

        # Assertions
        self.assertFalse(success)
        self.assertEqual(result, {})

        # Check if the text was correctly added to the error message in test_results
        self.assertEqual(len(self.tester.test_results), 1)
        self.assertIn("Expected 200, got 400 - Error: Invalid request format", self.tester.test_results[0]["details"])

if __name__ == '__main__':
    unittest.main()
