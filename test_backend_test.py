import unittest
from unittest.mock import patch
from backend_test import SWAVEAPITester

class TestSWAVEAPITester(unittest.TestCase):
    def setUp(self):
        self.tester = SWAVEAPITester()

    @patch('builtins.print')
    def test_log_test_success(self, mock_print):
        # Initial state checks
        self.assertEqual(self.tester.tests_run, 0)
        self.assertEqual(self.tester.tests_passed, 0)
        self.assertEqual(len(self.tester.failed_tests), 0)

        # Action
        self.tester.log_test("Test Success", True)

        # Assertions
        self.assertEqual(self.tester.tests_run, 1)
        self.assertEqual(self.tester.tests_passed, 1)
        self.assertEqual(len(self.tester.failed_tests), 0)

        # Allow for mock print verification using positional arg format
        mock_print.assert_any_call("✅ Test Success - PASSED")

    @patch('builtins.print')
    def test_log_test_failure(self, mock_print):
        # Initial state checks
        self.assertEqual(self.tester.tests_run, 0)
        self.assertEqual(self.tester.tests_passed, 0)
        self.assertEqual(len(self.tester.failed_tests), 0)

        # Action (using positional arguments to avoid keyword conflicts)
        self.tester.log_test("Test Failure", False, "Failure details")

        # Assertions
        self.assertEqual(self.tester.tests_run, 1)
        self.assertEqual(self.tester.tests_passed, 0)
        self.assertEqual(len(self.tester.failed_tests), 1)

        failed_entry = self.tester.failed_tests[0]
        self.assertEqual(failed_entry["test"], "Test Failure")
        self.assertEqual(failed_entry["error"], "Failure details")

if __name__ == '__main__':
    unittest.main()
