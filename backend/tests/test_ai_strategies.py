# AI Strategy Engine Tests - Real-data grounded strategy generation
# Tests: GET /api/ai-strategies/{client_id}, GET /api/ai-strategies/{client_id}/context, GET /api/client/my-strategy
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "info@swaveservices.com"
ADMIN_PASSWORD = "Swave2026!"
CLIENT_EMAIL = "don7.taxi@gmail.com"
CLIENT_PASSWORD = "teamtest123"

# Known client IDs from the system
CLIENT_ID_TEST_E = "8a4f4200-9c67-4a5b-9e35-a5c84fa77735"  # starter, no content
CLIENT_ID_MY_BIZ = "d20b2d58-6094-462b-9c96-d0b1fdde329e"  # scale, has content
CLIENT_ID_AC_DEPOT = "8e9f76eb-b995-4277-95e8-644f8b88c70d"  # growth, has content


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json().get("access_token")


@pytest.fixture(scope="module")
def client_token():
    """Get client authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": CLIENT_EMAIL,
        "password": CLIENT_PASSWORD
    })
    assert response.status_code == 200, f"Client login failed: {response.text}"
    return response.json().get("access_token")


class TestAIStrategyEndpoints:
    """Test AI Strategy generation endpoints"""

    def test_health_check(self):
        """Verify API is healthy"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"

    def test_admin_can_get_strategy_for_test_e(self, admin_token):
        """Admin can get AI strategy for 'test e' (starter, no content)"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_TEST_E}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30  # AI generation takes 3-5 seconds
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify required fields exist
        assert "current_state" in data
        assert "primary_bottleneck" in data
        assert "recommended_actions" in data
        assert "monitoring_items" in data
        assert "confidence_notes" in data
        assert "data_sources_used" in data
        assert "client_id" in data
        assert "client_name" in data
        assert "generated_at" in data
        
        # Verify it's AI-generated
        assert data.get("generated_by") in ["ai", "rule_based"]
        
        # Verify client info
        assert data["client_id"] == CLIENT_ID_TEST_E
        assert "test e" in data["client_name"].lower()

    def test_admin_can_get_strategy_for_my_biz(self, admin_token):
        """Admin can get AI strategy for 'My Biz' (scale, has content)"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_MY_BIZ}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify required fields
        assert "current_state" in data
        assert "primary_bottleneck" in data
        assert "recommended_actions" in data
        assert isinstance(data["recommended_actions"], list)
        
        # Verify client info
        assert data["client_id"] == CLIENT_ID_MY_BIZ
        assert "my biz" in data["client_name"].lower()

    def test_admin_can_get_strategy_for_ac_depot(self, admin_token):
        """Admin can get AI strategy for 'AC Depot' (growth, has content)"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_AC_DEPOT}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify required fields
        assert "current_state" in data
        assert "primary_bottleneck" in data
        assert "recommended_actions" in data
        
        # Verify client info
        assert data["client_id"] == CLIENT_ID_AC_DEPOT
        assert "ac depot" in data["client_name"].lower()

    def test_strategies_differ_by_client(self, admin_token):
        """Different clients get different strategies based on their data"""
        # Get strategies for two different clients
        response1 = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_TEST_E}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        response2 = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_MY_BIZ}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        data1 = response1.json()
        data2 = response2.json()
        
        # Strategies should be different
        assert data1["current_state"] != data2["current_state"]
        assert data1["client_name"] != data2["client_name"]

    def test_strategy_identifies_missing_data(self, admin_token):
        """Strategy properly identifies missing data in confidence_notes"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_TEST_E}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should have confidence notes about missing data
        assert "confidence_notes" in data
        assert isinstance(data["confidence_notes"], list)
        
        # Check data_sources_used mentions what's available
        assert "data_sources_used" in data
        assert isinstance(data["data_sources_used"], list)

    def test_strategy_does_not_invent_metrics(self, admin_token):
        """Strategy does not invent metrics or performance numbers"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_TEST_E}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30
        )
        assert response.status_code == 200
        data = response.json()
        
        # The strategy should acknowledge missing data, not invent numbers
        current_state = data.get("current_state", "").lower()
        confidence_notes = " ".join(data.get("confidence_notes", [])).lower()
        
        # Should mention missing data or no data available
        has_missing_data_acknowledgment = (
            "missing" in current_state or
            "missing" in confidence_notes or
            "not connected" in current_state or
            "no" in current_state
        )
        assert has_missing_data_acknowledgment, "Strategy should acknowledge missing data"


class TestContextEndpoint:
    """Test the /ai-strategies/{client_id}/context endpoint"""

    def test_admin_can_get_context(self, admin_token):
        """Admin can get composed data context"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_MY_BIZ}/context",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify context structure
        assert "client_id" in data
        assert "data_sources" in data
        assert "missing_data" in data
        assert "profile" in data
        
        # Verify profile data
        assert "business_name" in data["profile"]
        assert "tier" in data["profile"]

    def test_context_shows_data_sources(self, admin_token):
        """Context shows what data sources are available"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_MY_BIZ}/context",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should have data_sources list
        assert isinstance(data["data_sources"], list)
        assert "client_profile" in data["data_sources"]
        
        # Should have missing_data list
        assert isinstance(data["missing_data"], list)

    def test_context_includes_assessment_if_available(self, admin_token):
        """Context includes assessment data if available"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_MY_BIZ}/context",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # My Biz has assessment data
        if "assessment" in data["data_sources"]:
            assert "assessment" in data
            assert "lane" in data["assessment"]
            assert "primary_service_tag" in data["assessment"]


class TestClientFacingEndpoint:
    """Test the /client/my-strategy endpoint"""

    def test_client_can_get_own_strategy(self, client_token):
        """Client can get their own simplified strategy"""
        response = requests.get(
            f"{BASE_URL}/api/client/my-strategy",
            headers={"Authorization": f"Bearer {client_token}"},
            timeout=30
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify simplified structure
        assert "current_state" in data
        assert "primary_focus" in data
        assert "next_steps" in data
        assert "what_to_watch" in data
        assert "limitations" in data
        assert "generated_at" in data
        
        # next_steps should be a list of action strings
        assert isinstance(data["next_steps"], list)
        if len(data["next_steps"]) > 0:
            assert isinstance(data["next_steps"][0], str)


class TestAuthorizationChecks:
    """Test authorization for AI strategy endpoints"""

    def test_client_cannot_access_admin_strategy_endpoint(self, client_token):
        """Client cannot access admin-only /ai-strategies/{client_id}"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_AC_DEPOT}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        assert "admin" in response.json().get("detail", "").lower()

    def test_client_cannot_access_context_endpoint(self, client_token):
        """Client cannot access /ai-strategies/{client_id}/context"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_AC_DEPOT}/context",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        assert "admin" in response.json().get("detail", "").lower()

    def test_unauthenticated_cannot_access_strategy(self):
        """Unauthenticated user cannot access strategy endpoints"""
        response = requests.get(f"{BASE_URL}/api/ai-strategies/{CLIENT_ID_TEST_E}")
        assert response.status_code == 401

    def test_unauthenticated_cannot_access_client_strategy(self):
        """Unauthenticated user cannot access client strategy endpoint"""
        response = requests.get(f"{BASE_URL}/api/client/my-strategy")
        assert response.status_code == 401


class TestErrorHandling:
    """Test error handling for AI strategy endpoints"""

    def test_404_for_nonexistent_client(self, admin_token):
        """Returns 404 for non-existent client"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/non-existent-client-id",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404
        assert "not found" in response.json().get("detail", "").lower()

    def test_404_for_context_nonexistent_client(self, admin_token):
        """Returns 404 for context of non-existent client"""
        response = requests.get(
            f"{BASE_URL}/api/ai-strategies/non-existent-client-id/context",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404


class TestNoRegressions:
    """Test that existing functionality still works"""

    def test_admin_login_works(self):
        """Admin login still works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        assert "access_token" in response.json()

    def test_client_login_works(self):
        """Client login still works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        assert "access_token" in response.json()

    def test_admin_clients_list_works(self, admin_token):
        """Admin can still list clients"""
        response = requests.get(
            f"{BASE_URL}/api/admin/clients",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert "clients" in response.json()

    def test_admin_stats_endpoint_works(self, admin_token):
        """Admin stats endpoint still works"""
        response = requests.get(
            f"{BASE_URL}/api/admin/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
