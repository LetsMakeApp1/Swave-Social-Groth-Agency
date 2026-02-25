"""
Test suite for Admin Requests Section - Upgrade and Service Requests Management
Tests the new RequestsSection component and related API endpoints
"""
import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "client123"


class TestRequestsSectionAPIs:
    """Test the admin requests section APIs"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.admin_token = None
        self.client_token = None
    
    def get_admin_token(self):
        """Get admin authentication token"""
        if self.admin_token:
            return self.admin_token
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            self.admin_token = response.json().get("access_token")
            return self.admin_token
        pytest.skip(f"Admin login failed: {response.status_code} - {response.text}")
    
    def get_client_token(self):
        """Get client authentication token"""
        if self.client_token:
            return self.client_token
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        if response.status_code == 200:
            self.client_token = response.json().get("access_token")
            return self.client_token
        pytest.skip(f"Client login failed: {response.status_code} - {response.text}")
    
    # ============== ADMIN UPGRADE REQUESTS TESTS ==============
    
    def test_admin_get_upgrade_requests(self):
        """Test admin can fetch all upgrade requests"""
        token = self.get_admin_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "requests" in data, "Response should contain 'requests' key"
        assert isinstance(data["requests"], list), "Requests should be a list"
        print(f"✓ Found {len(data['requests'])} upgrade requests")
        
        # Verify request structure if any exist
        if data["requests"]:
            req = data["requests"][0]
            assert "id" in req, "Request should have 'id'"
            assert "user_id" in req, "Request should have 'user_id'"
            assert "status" in req, "Request should have 'status'"
            assert "current_tier" in req, "Request should have 'current_tier'"
            assert "requested_tier" in req, "Request should have 'requested_tier'"
            print(f"✓ Upgrade request structure validated: {req.get('email')} - {req.get('current_tier')} -> {req.get('requested_tier')}")
    
    def test_admin_get_service_requests(self):
        """Test admin can fetch all service requests"""
        token = self.get_admin_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "requests" in data, "Response should contain 'requests' key"
        assert isinstance(data["requests"], list), "Requests should be a list"
        print(f"✓ Found {len(data['requests'])} service requests")
        
        # Verify request structure if any exist
        if data["requests"]:
            req = data["requests"][0]
            assert "id" in req, "Request should have 'id'"
            assert "user_id" in req, "Request should have 'user_id'"
            assert "status" in req, "Request should have 'status'"
            assert "service_type" in req, "Request should have 'service_type'"
            assert "service_name" in req, "Request should have 'service_name'"
            print(f"✓ Service request structure validated: {req.get('email')} - {req.get('service_name')}")
    
    # ============== CLIENT UPGRADE REQUEST TESTS ==============
    
    def test_client_create_upgrade_request(self):
        """Test client can create an upgrade request"""
        token = self.get_client_token()
        response = self.session.post(
            f"{BASE_URL}/api/payments/upgrade",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "tier": "growth",
                "notes": "Test upgrade request from pytest"
            }
        )
        
        # Could be 200 or 400 if already on that tier
        assert response.status_code in [200, 400], f"Expected 200 or 400, got {response.status_code}: {response.text}"
        data = response.json()
        
        if response.status_code == 200:
            assert "status" in data, "Response should have 'status'"
            assert "upgrade_id" in data, "Response should have 'upgrade_id'"
            print(f"✓ Upgrade request created: {data.get('upgrade_id')}")
        else:
            print(f"✓ Upgrade request rejected (expected): {data.get('detail', data)}")
    
    def test_client_create_service_request(self):
        """Test client can create a service request"""
        token = self.get_client_token()
        response = self.session.post(
            f"{BASE_URL}/api/payments/service-request",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "service_type": "website",
                "service_name": "Business Website",
                "notes": "Test service request from pytest"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "status" in data, "Response should have 'status'"
        assert "request_id" in data, "Response should have 'request_id'"
        print(f"✓ Service request created: {data.get('request_id')}")
    
    # ============== ADMIN STATUS UPDATE TESTS ==============
    
    def test_admin_update_upgrade_request_status(self):
        """Test admin can update upgrade request status"""
        token = self.get_admin_token()
        
        # First get existing requests
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code != 200:
            pytest.skip("Could not fetch upgrade requests")
        
        requests_list = response.json().get("requests", [])
        if not requests_list:
            pytest.skip("No upgrade requests to test status update")
        
        # Get a pending request or the first one
        test_request = None
        for req in requests_list:
            if req.get("status") == "pending":
                test_request = req
                break
        
        if not test_request:
            test_request = requests_list[0]
        
        request_id = test_request["id"]
        
        # Test approve
        response = self.session.put(
            f"{BASE_URL}/api/admin/upgrade-requests/{request_id}/status?status=approved",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print(f"✓ Upgrade request {request_id} status updated to 'approved'")
        
        # Verify the update
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        updated_request = next((r for r in response.json().get("requests", []) if r["id"] == request_id), None)
        if updated_request:
            assert updated_request["status"] == "approved", f"Status should be 'approved', got {updated_request['status']}"
            print(f"✓ Verified upgrade request status is now 'approved'")
    
    def test_admin_update_service_request_status(self):
        """Test admin can update service request status"""
        token = self.get_admin_token()
        
        # First get existing requests
        response = self.session.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code != 200:
            pytest.skip("Could not fetch service requests")
        
        requests_list = response.json().get("requests", [])
        if not requests_list:
            pytest.skip("No service requests to test status update")
        
        # Get a pending request or the first one
        test_request = None
        for req in requests_list:
            if req.get("status") == "pending":
                test_request = req
                break
        
        if not test_request:
            test_request = requests_list[0]
        
        request_id = test_request["id"]
        
        # Test in_progress status
        response = self.session.put(
            f"{BASE_URL}/api/admin/service-requests/{request_id}/status?status=in_progress",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print(f"✓ Service request {request_id} status updated to 'in_progress'")
    
    # ============== AUTHORIZATION TESTS ==============
    
    def test_client_cannot_access_admin_upgrade_requests(self):
        """Test that client cannot access admin upgrade requests endpoint"""
        token = self.get_client_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Client correctly denied access to admin upgrade requests")
    
    def test_client_cannot_access_admin_service_requests(self):
        """Test that client cannot access admin service requests endpoint"""
        token = self.get_client_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Client correctly denied access to admin service requests")
    
    def test_unauthenticated_cannot_access_requests(self):
        """Test that unauthenticated users cannot access requests endpoints"""
        response = self.session.get(f"{BASE_URL}/api/admin/upgrade-requests")
        assert response.status_code in [401, 403], f"Expected 401 or 403, got {response.status_code}"
        
        response = self.session.get(f"{BASE_URL}/api/admin/service-requests")
        assert response.status_code in [401, 403], f"Expected 401 or 403, got {response.status_code}"
        print("✓ Unauthenticated users correctly denied access")


class TestRequestsSectionDataIntegrity:
    """Test data integrity for requests section"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
    
    def get_admin_token(self):
        """Get admin authentication token"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip(f"Admin login failed: {response.status_code}")
    
    def test_upgrade_requests_have_required_fields(self):
        """Test that upgrade requests have all required fields"""
        token = self.get_admin_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200
        requests_list = response.json().get("requests", [])
        
        required_fields = ["id", "user_id", "email", "current_tier", "requested_tier", "status", "created_at"]
        
        for req in requests_list:
            for field in required_fields:
                assert field in req, f"Upgrade request missing required field: {field}"
        
        print(f"✓ All {len(requests_list)} upgrade requests have required fields")
    
    def test_service_requests_have_required_fields(self):
        """Test that service requests have all required fields"""
        token = self.get_admin_token()
        response = self.session.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200
        requests_list = response.json().get("requests", [])
        
        required_fields = ["id", "user_id", "email", "service_type", "service_name", "status", "created_at"]
        
        for req in requests_list:
            for field in required_fields:
                assert field in req, f"Service request missing required field: {field}"
        
        print(f"✓ All {len(requests_list)} service requests have required fields")
    
    def test_request_status_values_are_valid(self):
        """Test that request status values are valid"""
        token = self.get_admin_token()
        
        valid_statuses = ["pending", "approved", "rejected", "in_progress", "completed"]
        
        # Check upgrade requests
        response = self.session.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        for req in response.json().get("requests", []):
            assert req["status"] in valid_statuses, f"Invalid upgrade request status: {req['status']}"
        
        # Check service requests
        response = self.session.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {token}"}
        )
        for req in response.json().get("requests", []):
            assert req["status"] in valid_statuses, f"Invalid service request status: {req['status']}"
        
        print("✓ All request statuses are valid")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
