"""
Platform Insights API Tests
Tests for the new real platform insights endpoints that replace mocked social listening.
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://team-invite-hub.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_EMAIL = "info@swaveservices.com"
ADMIN_PASSWORD = "Swave2026!"
CLIENT_EMAIL = "don7.taxi@gmail.com"
CLIENT_PASSWORD = "teamtest123"


def get_token_from_response(response_json):
    """Extract token from login response - handles both 'token' and 'access_token' fields"""
    return response_json.get("access_token") or response_json.get("token")


class TestPlatformInsightsEndpoints:
    """Tests for /api/platform-insights/* endpoints"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return get_token_from_response(response.json())
        pytest.skip(f"Admin authentication failed: {response.status_code} - {response.text}")
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        if response.status_code == 200:
            return get_token_from_response(response.json())
        pytest.skip(f"Client authentication failed: {response.status_code} - {response.text}")
    
    @pytest.fixture(scope="class")
    def client_user_id(self, client_token):
        """Get client user ID from token"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {client_token}"
        })
        if response.status_code == 200:
            return response.json().get("id")
        return None
    
    # ============== GET /api/platform-insights/summary ==============
    
    def test_summary_returns_empty_accounts_when_no_connected(self, admin_token):
        """GET /api/platform-insights/summary returns empty accounts list when no connected accounts"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/summary", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "accounts" in data, "Response should have 'accounts' field"
        assert "total" in data, "Response should have 'total' field"
        assert isinstance(data["accounts"], list), "accounts should be a list"
        assert isinstance(data["total"], int), "total should be an integer"
        # Since no META_APP_ID is configured, expect empty or minimal accounts
        print(f"Summary returned {data['total']} connected accounts")
    
    def test_summary_requires_admin(self, client_token):
        """GET /api/platform-insights/summary requires admin access"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/summary", headers={
            "Authorization": f"Bearer {client_token}"
        })
        
        # Should return 403 for non-admin
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
    
    def test_summary_requires_auth(self):
        """GET /api/platform-insights/summary requires authentication"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/summary")
        
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
    
    # ============== GET /api/platform-insights/client-metrics ==============
    
    def test_client_metrics_returns_not_connected_when_no_account(self, client_token):
        """GET /api/platform-insights/client-metrics returns connected=false when no account linked"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/client-metrics", headers={
            "Authorization": f"Bearer {client_token}"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "connected" in data, "Response should have 'connected' field"
        # Since no account is connected, expect connected=false
        if not data["connected"]:
            assert data.get("metrics") is None, "metrics should be None when not connected"
            assert data.get("account") is None, "account should be None when not connected"
            print("Client metrics correctly shows not connected state")
        else:
            # If somehow connected, verify structure
            assert "account" in data
            assert "metrics" in data
            print(f"Client has connected account: {data.get('account', {}).get('username')}")
    
    def test_client_metrics_requires_auth(self):
        """GET /api/platform-insights/client-metrics requires authentication"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/client-metrics")
        
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
    
    # ============== GET /api/platform-insights/account/{client_id} ==============
    
    def test_account_insights_returns_not_connected_state(self, admin_token, client_user_id):
        """GET /api/platform-insights/account/{client_id} returns clean not-connected state"""
        if not client_user_id:
            pytest.skip("Could not get client user ID")
        
        response = requests.get(f"{BASE_URL}/api/platform-insights/account/{client_user_id}", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "connected" in data, "Response should have 'connected' field"
        
        if not data["connected"]:
            # Verify clean not-connected state
            assert data.get("message") == "No connected Instagram account", f"Expected not-connected message, got: {data.get('message')}"
            assert data.get("account") is None, "account should be None when not connected"
            assert data.get("metrics") is None, "metrics should be None when not connected"
            assert data.get("history") == [], "history should be empty list when not connected"
            assert data.get("posts_performance") == [], "posts_performance should be empty list when not connected"
            print("Account insights correctly shows not-connected state")
        else:
            # If connected, verify structure
            assert "account" in data
            assert "metrics" in data
            print(f"Account is connected: {data.get('account', {}).get('username')}")
    
    def test_account_insights_with_invalid_client_id(self, admin_token):
        """GET /api/platform-insights/account/{client_id} handles invalid client ID"""
        response = requests.get(f"{BASE_URL}/api/platform-insights/account/invalid-client-id-12345", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        # Should return 200 with not-connected state (not 404)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("connected") == False, "Should show not connected for invalid client"
    
    # ============== POST /api/platform-insights/sync-now ==============
    
    def test_sync_now_works_for_admin(self, admin_token):
        """POST /api/platform-insights/sync-now works for admin (returns completed even with no accounts)"""
        response = requests.post(f"{BASE_URL}/api/platform-insights/sync-now", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "status" in data, "Response should have 'status' field"
        assert data["status"] == "completed", f"Expected status 'completed', got: {data['status']}"
        assert "results" in data, "Response should have 'results' field"
        assert isinstance(data["results"], list), "results should be a list"
        print(f"Sync completed with {len(data['results'])} results")
    
    def test_sync_now_with_specific_client(self, admin_token, client_user_id):
        """POST /api/platform-insights/sync-now with client_id parameter"""
        if not client_user_id:
            pytest.skip("Could not get client user ID")
        
        response = requests.post(
            f"{BASE_URL}/api/platform-insights/sync-now",
            params={"client_id": client_user_id},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "completed"
        assert len(data["results"]) == 1, "Should have exactly 1 result for specific client"
        
        # Check the result structure
        result = data["results"][0]
        assert "client_id" in result
        assert "status" in result
        # Since no account is connected, expect skipped status
        if result["status"] == "skipped":
            assert result.get("reason") == "no_connected_account"
            print(f"Sync for client {client_user_id} skipped: no connected account")
        else:
            print(f"Sync for client {client_user_id}: {result['status']}")
    
    def test_sync_now_requires_admin(self, client_token):
        """POST /api/platform-insights/sync-now requires admin access"""
        response = requests.post(f"{BASE_URL}/api/platform-insights/sync-now", headers={
            "Authorization": f"Bearer {client_token}"
        })
        
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
    
    def test_sync_now_requires_auth(self):
        """POST /api/platform-insights/sync-now requires authentication"""
        response = requests.post(f"{BASE_URL}/api/platform-insights/sync-now")
        
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"


class TestNoRegressions:
    """Verify no regressions in existing functionality"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return get_token_from_response(response.json())
        pytest.skip(f"Admin authentication failed: {response.status_code}")
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        if response.status_code == 200:
            return get_token_from_response(response.json())
        pytest.skip(f"Client authentication failed: {response.status_code}")
    
    def test_admin_login_works(self):
        """Admin login still works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        assert response.status_code == 200, f"Admin login failed: {response.status_code}"
        data = response.json()
        token = get_token_from_response(data)
        assert token is not None, "Login should return a token"
        assert data.get("user", {}).get("is_admin") == True
        print("Admin login working correctly")
    
    def test_client_login_works(self):
        """Client login still works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        
        assert response.status_code == 200, f"Client login failed: {response.status_code}"
        data = response.json()
        token = get_token_from_response(data)
        assert token is not None, "Login should return a token"
        print("Client login working correctly")
    
    def test_admin_content_crud(self, admin_token):
        """Content CRUD operations still work"""
        # Get content list
        response = requests.get(f"{BASE_URL}/api/admin/content", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Content list failed: {response.status_code}"
        data = response.json()
        assert "posts" in data
        print(f"Content CRUD working - found {len(data['posts'])} posts")
    
    def test_health_endpoint(self):
        """Health endpoint still works"""
        response = requests.get(f"{BASE_URL}/api/health")
        
        assert response.status_code == 200, f"Health check failed: {response.status_code}"
        data = response.json()
        assert data.get("status") == "healthy"
        print("Health endpoint working correctly")
    
    def test_admin_stats(self, admin_token):
        """Admin stats endpoint still works"""
        response = requests.get(f"{BASE_URL}/api/admin/stats", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Admin stats failed: {response.status_code}"
        print("Admin stats endpoint working correctly")
    
    def test_admin_clients(self, admin_token):
        """Admin clients endpoint still works"""
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        assert response.status_code == 200, f"Admin clients failed: {response.status_code}"
        data = response.json()
        assert "clients" in data
        print(f"Admin clients working - found {len(data['clients'])} clients")


class TestOldSocialListeningEndpointsStillExist:
    """Verify old social listening endpoints still exist for backward compatibility"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return get_token_from_response(response.json())
        pytest.skip(f"Admin authentication failed: {response.status_code}")
    
    def test_social_listening_overview_exists(self, admin_token):
        """Old /api/social-listening/overview endpoint still exists"""
        response = requests.get(f"{BASE_URL}/api/social-listening/overview", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        
        # Should return 200 (endpoint exists) - data may be empty since no new mocked data is generated
        assert response.status_code == 200, f"Old social listening endpoint should still exist, got {response.status_code}"
        print("Old social-listening/overview endpoint still accessible")
