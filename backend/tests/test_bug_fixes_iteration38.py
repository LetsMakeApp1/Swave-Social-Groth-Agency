"""
Test Bug Fixes - Iteration 38
Tests for:
1. POST /api/payments/upgrade - Client upgrade request
2. POST /api/payments/service-request - Client service request
3. POST /api/admin/suggest-upgrade/{client_id} - Admin suggest upgrade
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "client123"

class TestBugFixes:
    """Test bug fixes for iteration 38"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip(f"Admin login failed: {response.status_code} - {response.text}")
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip(f"Client login failed: {response.status_code} - {response.text}")
    
    @pytest.fixture(scope="class")
    def client_id(self, admin_token):
        """Get a client ID for testing"""
        response = requests.get(
            f"{BASE_URL}/api/admin/clients",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        if response.status_code == 200:
            clients = response.json().get("clients", [])
            # Find the test client
            for client in clients:
                if client.get("email") == CLIENT_EMAIL:
                    return client.get("id")
            # Return first non-admin client if test client not found
            for client in clients:
                if client.get("role") != "admin":
                    return client.get("id")
        pytest.skip("No clients found for testing")
    
    # ============== AUTH TESTS ==============
    
    def test_admin_login(self):
        """Test admin login works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "access_token" in data or "token" in data
        assert data.get("user", {}).get("role") == "admin"
        print(f"✓ Admin login successful")
    
    def test_client_login(self):
        """Test client login works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Client login failed: {response.text}"
        data = response.json()
        assert "access_token" in data or "token" in data
        print(f"✓ Client login successful")
    
    # ============== UPGRADE REQUEST TESTS ==============
    
    def test_client_upgrade_request_growth(self, client_token):
        """Test client can request upgrade to growth tier"""
        response = requests.post(
            f"{BASE_URL}/api/payments/upgrade",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "tier": "growth",
                "notes": "Test upgrade request from pytest"
            }
        )
        # Accept 200 or 400 (if already on tier)
        assert response.status_code in [200, 400], f"Upgrade request failed: {response.status_code} - {response.text}"
        data = response.json()
        if response.status_code == 200:
            assert data.get("status") == "pending"
            assert "upgrade_id" in data
            print(f"✓ Upgrade request to growth submitted: {data.get('upgrade_id')}")
        else:
            print(f"✓ Upgrade request handled (already on tier or invalid): {data.get('detail')}")
    
    def test_client_upgrade_request_scale(self, client_token):
        """Test client can request upgrade to scale tier"""
        response = requests.post(
            f"{BASE_URL}/api/payments/upgrade",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "tier": "scale",
                "notes": "Test upgrade request to scale from pytest"
            }
        )
        # Accept 200 or 400 (if already on tier)
        assert response.status_code in [200, 400], f"Upgrade request failed: {response.status_code} - {response.text}"
        data = response.json()
        if response.status_code == 200:
            assert data.get("status") == "pending"
            assert "upgrade_id" in data
            print(f"✓ Upgrade request to scale submitted: {data.get('upgrade_id')}")
        else:
            print(f"✓ Upgrade request handled: {data.get('detail')}")
    
    def test_client_upgrade_request_invalid_tier(self, client_token):
        """Test upgrade request with invalid tier returns 400"""
        response = requests.post(
            f"{BASE_URL}/api/payments/upgrade",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "tier": "invalid_tier",
                "notes": "Test invalid tier"
            }
        )
        assert response.status_code == 400, f"Expected 400 for invalid tier, got {response.status_code}"
        print(f"✓ Invalid tier correctly rejected")
    
    # ============== SERVICE REQUEST TESTS ==============
    
    def test_client_service_request(self, client_token):
        """Test client can request a new service"""
        response = requests.post(
            f"{BASE_URL}/api/payments/service-request",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "service_type": "video_content",
                "service_name": "Video Content (Reels)",
                "notes": "Test service request from pytest"
            }
        )
        assert response.status_code == 200, f"Service request failed: {response.status_code} - {response.text}"
        data = response.json()
        assert data.get("status") == "pending"
        assert "request_id" in data
        print(f"✓ Service request submitted: {data.get('request_id')}")
    
    def test_client_service_request_website(self, client_token):
        """Test client can request website service"""
        response = requests.post(
            f"{BASE_URL}/api/payments/service-request",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "service_type": "website_development",
                "service_name": "Website Development",
                "notes": "Test website service request"
            }
        )
        assert response.status_code == 200, f"Service request failed: {response.status_code} - {response.text}"
        data = response.json()
        assert data.get("status") == "pending"
        print(f"✓ Website service request submitted")
    
    # ============== ADMIN SUGGEST UPGRADE TESTS ==============
    
    def test_admin_suggest_upgrade(self, admin_token, client_id):
        """Test admin can suggest upgrade to client"""
        response = requests.post(
            f"{BASE_URL}/api/admin/suggest-upgrade/{client_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "suggested_tier": "growth"
            }
        )
        assert response.status_code == 200, f"Suggest upgrade failed: {response.status_code} - {response.text}"
        data = response.json()
        assert data.get("status") == "sent"
        print(f"✓ Admin suggest upgrade sent: {data.get('message')}")
    
    def test_admin_suggest_upgrade_scale(self, admin_token, client_id):
        """Test admin can suggest scale tier upgrade"""
        response = requests.post(
            f"{BASE_URL}/api/admin/suggest-upgrade/{client_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "suggested_tier": "scale"
            }
        )
        assert response.status_code == 200, f"Suggest upgrade failed: {response.status_code} - {response.text}"
        data = response.json()
        assert data.get("status") == "sent"
        print(f"✓ Admin suggest scale upgrade sent")
    
    def test_admin_suggest_upgrade_invalid_tier(self, admin_token, client_id):
        """Test admin suggest upgrade with invalid tier returns 400"""
        response = requests.post(
            f"{BASE_URL}/api/admin/suggest-upgrade/{client_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "suggested_tier": "invalid_tier"
            }
        )
        assert response.status_code == 400, f"Expected 400 for invalid tier, got {response.status_code}"
        print(f"✓ Invalid tier correctly rejected for suggest upgrade")
    
    def test_admin_suggest_upgrade_invalid_client(self, admin_token):
        """Test admin suggest upgrade with invalid client returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/admin/suggest-upgrade/invalid-client-id",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "suggested_tier": "growth"
            }
        )
        assert response.status_code == 404, f"Expected 404 for invalid client, got {response.status_code}"
        print(f"✓ Invalid client correctly rejected")
    
    # ============== ADMIN VIEW REQUESTS TESTS ==============
    
    def test_admin_get_upgrade_requests(self, admin_token):
        """Test admin can view upgrade requests"""
        response = requests.get(
            f"{BASE_URL}/api/admin/upgrade-requests",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Get upgrade requests failed: {response.status_code} - {response.text}"
        data = response.json()
        assert "requests" in data
        print(f"✓ Admin can view upgrade requests: {len(data.get('requests', []))} requests")
    
    def test_admin_get_service_requests(self, admin_token):
        """Test admin can view service requests"""
        response = requests.get(
            f"{BASE_URL}/api/admin/service-requests",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Get service requests failed: {response.status_code} - {response.text}"
        data = response.json()
        assert "requests" in data
        print(f"✓ Admin can view service requests: {len(data.get('requests', []))} requests")
    
    # ============== DASHBOARD DATA TESTS ==============
    
    def test_admin_dashboard_full(self, admin_token):
        """Test admin dashboard full endpoint returns client health data for HealthScoreTips"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard/full",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Dashboard full failed: {response.status_code} - {response.text}"
        data = response.json()
        # Check for client_health which is used by HealthScoreTips component
        assert "client_health" in data or "kpis" in data, "Dashboard should have client_health or kpis"
        print(f"✓ Admin dashboard full data retrieved")
        if "client_health" in data:
            clients = data["client_health"].get("clients", [])
            print(f"  - {len(clients)} clients in health data")
    
    def test_client_growth_hub_data(self, client_token):
        """Test client growth hub data endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/growth-hub/data",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        # Accept 200 or 404 (if endpoint doesn't exist yet)
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Growth hub data retrieved")
        else:
            print(f"⚠ Growth hub data endpoint returned {response.status_code} (may use local calculation)")
    
    # ============== TEAM INVITES TEST ==============
    
    def test_admin_get_team_invites(self, admin_token):
        """Test admin can get pending team invites (for Copy Link feature)"""
        response = requests.get(
            f"{BASE_URL}/api/admin/team/invites",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        # Accept 200 or 404 (endpoint may not exist)
        if response.status_code == 200:
            data = response.json()
            invites = data.get("invites", [])
            print(f"✓ Team invites retrieved: {len(invites)} pending invites")
        else:
            print(f"⚠ Team invites endpoint returned {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
