import sys
import unittest
from unittest.mock import MagicMock, patch

# In order to safely test test_phase2_endpoints in an environment without requests
# without polluting the global test environment for other test files,
# we mock requests only within the setup of this specific test module.

class TestPhase2Endpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # We use a patch.dict to temporarily inject 'requests' into sys.modules
        cls.module_patcher = patch.dict('sys.modules', {'requests': MagicMock()})
        cls.module_patcher.start()

        # Now we can safely import the module
        import test_phase2_endpoints
        cls.test_phase2_endpoints = test_phase2_endpoints

    @classmethod
    def tearDownClass(cls):
        cls.module_patcher.stop()

    def test_get_auth_token_exception(self):
        """Test that get_auth_token handles exceptions from requests.post."""
        # Setup the mock to raise an exception
        # We need to mock the post method on the requests mock we injected
        mock_requests = sys.modules['requests']
        mock_requests.post.side_effect = Exception("Mock network error")

        # Execute the function
        result = self.test_phase2_endpoints.get_auth_token()

        # Verify the exception was handled and None is returned
        self.assertIsNone(result)

        # Verify that post was actually called
        mock_requests.post.assert_called_once_with(
            f"{self.test_phase2_endpoints.BASE_URL}/auth/login",
            json={"email": self.test_phase2_endpoints.TEST_EMAIL, "password": self.test_phase2_endpoints.TEST_PASSWORD}
        )

        # Reset the mock for other tests if any
        mock_requests.post.reset_mock()

if __name__ == '__main__':
    unittest.main()
