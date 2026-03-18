"""
SWAVE Pre-launch Cleanup Verification Tests - Iteration 59
Tests to verify no core flows were broken after cleanup pass:
1. Quiz router removed (should 404)
2. Assessment endpoints still work
3. Health endpoint works
4. Strategy calls system works
5. Route redirects work as expected
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealthAndBasics:
    """Basic health and API availability tests"""
    
    def test_api_health(self):
        """GET /api/health should return healthy status"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print(f"✓ Health check passed: {data}")
    
    def test_api_root(self):
        """GET /api/ should return API info"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "SWAVE" in data.get("message", "")
        print(f"✓ API root check passed: {data}")


class TestQuizRouterRemoved:
    """Tests to verify quiz router was properly removed"""
    
    def test_quiz_submit_returns_404(self):
        """POST /api/quiz/submit should return 404 (router removed)"""
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json={
            "business_name": "Test",
            "email": "test@example.com"
        })
        # Should be 404 since quiz router was removed
        assert response.status_code == 404, f"Expected 404 but got {response.status_code}"
        print(f"✓ Quiz submit correctly returns 404 (router removed)")
    
    def test_quiz_result_returns_404(self):
        """GET /api/quiz/result/{id} should return 404 (router removed)"""
        response = requests.get(f"{BASE_URL}/api/quiz/result/test-id-123")
        assert response.status_code == 404, f"Expected 404 but got {response.status_code}"
        print(f"✓ Quiz result correctly returns 404 (router removed)")


class TestAssessmentEndpoints:
    """Tests for assessment endpoints that should still work"""
    
    def test_assessment_pricing(self):
        """GET /api/assessment/pricing should return pricing config"""
        response = requests.get(f"{BASE_URL}/api/assessment/pricing")
        assert response.status_code == 200
        data = response.json()
        assert "tiers" in data or "starter" in str(data) or "growth" in str(data)
        print(f"✓ Assessment pricing endpoint works")
    
    def test_assessment_submit(self):
        """POST /api/assessment/submit should work"""
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json={
            "lane": "social",
            "business_name": "Test Cleanup Business",
            "email": "cleanup-test@example.com",
            "contact_name": "Test Contact",
            "primary_goal": "build_brand",
            "business_stage": "established",
            "budget_range": "500_1500"
        })
        assert response.status_code == 200, f"Expected 200 but got {response.status_code}: {response.text}"
        data = response.json()
        assert "id" in data
        assert "recommended_tier" in data
        print(f"✓ Assessment submit works, got result id: {data.get('id')}")
        return data.get("id")
    
    def test_assessment_result_get(self):
        """GET /api/assessment/result/{id} should work"""
        # First submit to get an ID
        submit_response = requests.post(f"{BASE_URL}/api/assessment/submit", json={
            "lane": "build",
            "business_name": "Test Get Result",
            "email": "getresult-test@example.com",
            "primary_goal": "get_customers"
        })
        assert submit_response.status_code == 200
        result_id = submit_response.json().get("id")
        
        # Now get the result
        response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert response.status_code == 200
        data = response.json()
        assert data.get("id") == result_id
        print(f"✓ Assessment result GET works for id: {result_id}")


class TestAssessmentScheduleCall:
    """Test that assessment schedule-call delegates to strategy_calls"""
    
    def test_assessment_schedule_call_endpoint(self):
        """POST /api/assessment/result/{id}/schedule-call should work"""
        # First create an assessment result
        submit_response = requests.post(f"{BASE_URL}/api/assessment/submit", json={
            "lane": "social",
            "business_name": "Schedule Call Test",
            "email": "schedule-test@example.com",
            "contact_name": "Test Scheduler"
        })
        assert submit_response.status_code == 200
        result_id = submit_response.json().get("id")
        
        # Now schedule a call
        response = requests.post(f"{BASE_URL}/api/assessment/result/{result_id}/schedule-call", json={
            "date": "2026-02-15",
            "time_slot": "10:00 AM",
            "name": "Test Scheduler",
            "email": "schedule-test@example.com",
            "notes": "Test call from cleanup verification"
        })
        # Should work - delegates to strategy_calls
        assert response.status_code == 200, f"Expected 200 but got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") in ["scheduled", "success"]
        print(f"✓ Assessment schedule-call works (delegates to strategy_calls)")


class TestClientScheduleCall:
    """Test that client /schedule-call delegates to strategy_calls"""
    
    def test_client_schedule_call_endpoint(self):
        """POST /api/schedule-call should work"""
        response = requests.post(f"{BASE_URL}/api/schedule-call", json={
            "date": "2026-02-20",
            "time_slot": "2:00 PM",
            "name": "Direct Schedule Test",
            "email": "direct-schedule@example.com",
            "phone": "+1234567890",
            "notes": "Direct booking test from cleanup verification"
        })
        # Should work - creates minimal assessment record and delegates to strategy_calls
        assert response.status_code == 200, f"Expected 200 but got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") in ["scheduled", "success"]
        assert "booking_id" in data
        print(f"✓ Client /schedule-call works (delegates to strategy_calls)")


class TestAuthenticationFlows:
    """Test authentication flows still work"""
    
    def test_admin_login(self):
        """POST /api/auth/login with admin credentials should work"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert response.status_code == 200, f"Admin login failed: {response.status_code} - {response.text}"
        data = response.json()
        assert "token" in data
        print(f"✓ Admin login works")
        return data.get("token")
    
    def test_client_login(self):
        """POST /api/auth/login with client credentials should work"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        assert response.status_code == 200, f"Client login failed: {response.status_code} - {response.text}"
        data = response.json()
        assert "token" in data
        print(f"✓ Client login works")
        return data.get("token")


class TestAdminEndpoints:
    """Test admin endpoints still work after cleanup"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed - cannot test admin endpoints")
        return response.json().get("token")
    
    def test_admin_stats(self, admin_token):
        """GET /api/admin/stats should work"""
        response = requests.get(f"{BASE_URL}/api/admin/stats", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        assert response.status_code == 200, f"Admin stats failed: {response.status_code}"
        print(f"✓ Admin stats endpoint works")
    
    def test_admin_clients(self, admin_token):
        """GET /api/admin/clients should work"""
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        assert response.status_code == 200, f"Admin clients failed: {response.status_code}"
        data = response.json()
        assert "clients" in data
        print(f"✓ Admin clients endpoint works")
    
    def test_admin_settings(self, admin_token):
        """GET /api/admin/settings should work"""
        response = requests.get(f"{BASE_URL}/api/admin/settings", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        assert response.status_code == 200, f"Admin settings failed: {response.status_code}"
        print(f"✓ Admin settings endpoint works")


class TestClientEndpoints:
    """Test client endpoints still work after cleanup"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        if response.status_code != 200:
            pytest.skip("Client login failed - cannot test client endpoints")
        return response.json().get("token")
    
    def test_client_profile(self, client_token):
        """GET /api/client/profile should work"""
        response = requests.get(f"{BASE_URL}/api/client/profile", headers={
            "Authorization": f"Bearer {client_token}"
        })
        assert response.status_code == 200, f"Client profile failed: {response.status_code}"
        print(f"✓ Client profile endpoint works")
    
    def test_client_content(self, client_token):
        """GET /api/client/content should work"""
        response = requests.get(f"{BASE_URL}/api/client/content", headers={
            "Authorization": f"Bearer {client_token}"
        })
        assert response.status_code == 200, f"Client content failed: {response.status_code}"
        print(f"✓ Client content endpoint works")
    
    def test_client_invoices(self, client_token):
        """GET /api/client/invoices should work"""
        response = requests.get(f"{BASE_URL}/api/client/invoices", headers={
            "Authorization": f"Bearer {client_token}"
        })
        assert response.status_code == 200, f"Client invoices failed: {response.status_code}"
        print(f"✓ Client invoices endpoint works")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
