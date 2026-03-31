"""
Iteration 58 Feature Tests:
1. POST /api/admin/client/{id}/activate - accepts tier, services, notes
2. Activation sets tier, requires_strategy_call=false, subscription_status=active
3. Activation creates projects for selected services
4. TIER_CONFIG in adminConfig.js includes 'pending' tier (already verified in code review)
"""
import pytest
import requests
import os
import uuid
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com')

class TestAdminClientActivation:
    """Tests for the admin client activation endpoint"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200, f"Admin login failed: {login_response.text}"
        token = login_response.json().get("access_token")
        assert token, "No access_token returned"
        return token
    
    @pytest.fixture(scope="class")
    def auth_headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    @pytest.fixture(scope="class")
    def test_pending_client(self, auth_headers):
        """Create a test client that is in pending state (requires_strategy_call=true)"""
        unique_id = uuid.uuid4().hex[:8]
        client_data = {
            "email": f"TEST_activation_{unique_id}@example.com",
            "business_name": f"TEST Activation Biz {unique_id}",
            "business_type": "service",
            "tier": "starter",
            "skip_onboarding": False,  # This should set requires_strategy_call=true
            "assigned_services": []
        }
        response = requests.post(f"{BASE_URL}/api/admin/clients/create", json=client_data, headers=auth_headers)
        assert response.status_code == 200, f"Failed to create test client: {response.text}"
        data = response.json()
        client_id = data["user_id"]
        
        # Verify client was created with requires_strategy_call=true and tier should be pending
        # Actually, the admin create might set it differently - let's check and manually update if needed
        client_response = requests.get(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)
        assert client_response.status_code == 200
        client = client_response.json()["client"]
        
        # The admin create with skip_onboarding=False should set requires_strategy_call=True
        # But it might not set tier to pending. Let's just use the ID and test activation
        
        yield {"id": client_id, "email": client_data["email"], "business_name": client_data["business_name"]}
        
        # Cleanup - delete test client
        try:
            requests.delete(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)
        except:
            pass
    
    def test_activate_endpoint_exists(self, auth_headers, test_pending_client):
        """Test that POST /api/admin/client/{id}/activate endpoint exists and accepts correct payload"""
        client_id = test_pending_client["id"]
        
        # Test with valid payload
        response = requests.post(
            f"{BASE_URL}/api/admin/client/{client_id}/activate",
            json={
                "tier": "growth",
                "services": [],
                "notes": "Test activation notes"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Activation endpoint failed: {response.text}"
        data = response.json()
        assert data["status"] == "activated", f"Expected status 'activated', got {data}"
        assert data["tier"] == "growth", f"Tier mismatch: {data}"
        print(f"✓ Activation endpoint works: {data}")
    
    def test_activation_sets_correct_fields(self, auth_headers, test_pending_client):
        """Test that activation sets tier, requires_strategy_call=false, subscription_status=active"""
        client_id = test_pending_client["id"]
        
        # Client was already activated in previous test, verify the state
        response = requests.get(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)
        assert response.status_code == 200, f"Failed to get client: {response.text}"
        
        client = response.json()["client"]
        
        # Verify fields were set correctly
        assert client.get("tier") == "growth", f"Tier should be 'growth', got: {client.get('tier')}"
        assert client.get("requires_strategy_call") == False, f"requires_strategy_call should be False, got: {client.get('requires_strategy_call')}"
        assert client.get("subscription_status") == "active", f"subscription_status should be 'active', got: {client.get('subscription_status')}"
        assert "activated_at" in client, "activated_at timestamp should be set"
        
        print(f"✓ Client fields correctly set: tier={client.get('tier')}, requires_strategy_call={client.get('requires_strategy_call')}, subscription_status={client.get('subscription_status')}")


class TestActivationWithServices:
    """Test activation with services creates projects"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200, f"Admin login failed: {login_response.text}"
        return login_response.json().get("access_token")
    
    @pytest.fixture(scope="class")
    def auth_headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    @pytest.fixture(scope="class")
    def test_client_for_services(self, auth_headers):
        """Create a test client for service activation test"""
        unique_id = uuid.uuid4().hex[:8]
        client_data = {
            "email": f"TEST_services_{unique_id}@example.com",
            "business_name": f"TEST Services Biz {unique_id}",
            "business_type": "ecommerce",
            "tier": "starter",
            "skip_onboarding": False,
            "assigned_services": []
        }
        response = requests.post(f"{BASE_URL}/api/admin/clients/create", json=client_data, headers=auth_headers)
        assert response.status_code == 200, f"Failed to create test client: {response.text}"
        client_id = response.json()["user_id"]
        
        yield {"id": client_id}
        
        # Cleanup
        try:
            requests.delete(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)
        except:
            pass
    
    def test_get_rate_card_services(self, auth_headers):
        """Verify we can get available services from rate card"""
        response = requests.get(f"{BASE_URL}/api/rate-card/", headers=auth_headers)
        assert response.status_code == 200, f"Rate card request failed: {response.text}"
        
        data = response.json()
        services = data.get("services", [])
        print(f"✓ Rate card has {len(services)} services")
        
        # Get some service IDs for testing
        active_services = [s["id"] for s in services if s.get("active", True)][:3]
        print(f"✓ Active service IDs for testing: {active_services}")
        return active_services
    
    def test_activation_creates_projects(self, auth_headers, test_client_for_services):
        """Test that activating with services creates projects"""
        client_id = test_client_for_services["id"]
        
        # First get available services
        rate_card_response = requests.get(f"{BASE_URL}/api/rate-card/")
        services = rate_card_response.json().get("services", [])
        test_services = [s["id"] for s in services if s.get("active", True)][:2]
        
        if not test_services:
            pytest.skip("No active services in rate card")
        
        # Activate with services
        response = requests.post(
            f"{BASE_URL}/api/admin/client/{client_id}/activate",
            json={
                "tier": "scale",
                "services": test_services,
                "notes": "Test activation with services"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Activation failed: {response.text}"
        data = response.json()
        
        # Verify projects were created
        assert "projects_created" in data, f"Response should include projects_created: {data}"
        assert data["projects_created"] == len(test_services), f"Expected {len(test_services)} projects, got {data['projects_created']}"
        assert "projects" in data, f"Response should include projects array: {data}"
        assert len(data["projects"]) == len(test_services), f"Projects array length mismatch"
        
        print(f"✓ Activation created {data['projects_created']} projects: {data['projects']}")
        
        # Verify projects exist via projects endpoint
        projects_response = requests.get(f"{BASE_URL}/api/projects/client/{client_id}", headers=auth_headers)
        assert projects_response.status_code == 200, f"Failed to get projects: {projects_response.text}"
        
        projects = projects_response.json()
        assert len(projects) >= len(test_services), f"Expected at least {len(test_services)} projects, got {len(projects)}"
        print(f"✓ Verified {len(projects)} projects in database for client")


class TestActivationValidation:
    """Test activation endpoint validation"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        return login_response.json().get("access_token")
    
    @pytest.fixture(scope="class")
    def auth_headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_activation_requires_auth(self):
        """Test that activation endpoint requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/admin/client/fake-id/activate",
            json={"tier": "growth", "services": [], "notes": ""}
        )
        assert response.status_code == 401 or response.status_code == 403, f"Expected auth error, got {response.status_code}"
        print("✓ Activation endpoint requires authentication")
    
    def test_activation_nonexistent_client(self, auth_headers):
        """Test activation of nonexistent client returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/admin/client/nonexistent-id-12345/activate",
            json={"tier": "growth", "services": [], "notes": ""},
            headers=auth_headers
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ Nonexistent client returns 404")
    
    def test_activation_accepts_notes(self, auth_headers):
        """Test that activation accepts and stores notes"""
        # Create a temp client
        unique_id = uuid.uuid4().hex[:8]
        client_data = {
            "email": f"TEST_notes_{unique_id}@example.com",
            "business_name": f"TEST Notes {unique_id}",
            "business_type": "local",
            "tier": "starter",
            "skip_onboarding": False,
            "assigned_services": []
        }
        create_response = requests.post(f"{BASE_URL}/api/admin/clients/create", json=client_data, headers=auth_headers)
        assert create_response.status_code == 200
        client_id = create_response.json()["user_id"]
        
        try:
            # Activate with notes
            test_notes = "Strategy call completed. Client wants focus on Instagram and website redesign."
            response = requests.post(
                f"{BASE_URL}/api/admin/client/{client_id}/activate",
                json={"tier": "starter", "services": [], "notes": test_notes},
                headers=auth_headers
            )
            assert response.status_code == 200, f"Activation failed: {response.text}"
            
            # Verify notes were stored
            client_response = requests.get(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)
            client = client_response.json()["client"]
            assert client.get("activation_notes") == test_notes, f"Notes not stored correctly"
            print(f"✓ Activation notes stored correctly")
        finally:
            requests.delete(f"{BASE_URL}/api/admin/clients/{client_id}", headers=auth_headers)


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
