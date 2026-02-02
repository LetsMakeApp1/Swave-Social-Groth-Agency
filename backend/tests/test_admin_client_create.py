"""
Test suite for SWAVE v1 Production Launch fixes:
1. POST /api/admin/clients/create - Admin creates client bypassing assessment/onboarding
2. Logo upload in onboarding - POST /api/onboarding/upload-asset
3. RouteGuard allows clients with onboarding_skipped to access dashboard
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
TEST_CLIENT_EMAIL = "testadminclient@example.com"
TEST_CLIENT_PASSWORD = "agkwEqpgLEnf"


class TestAdminClientCreate:
    """Tests for POST /api/admin/clients/create endpoint"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        return data.get("access_token") or data.get("token")
    
    def test_admin_login(self, admin_token):
        """Verify admin can login"""
        assert admin_token is not None
        print(f"Admin token obtained successfully")
    
    def test_create_client_success(self, admin_token):
        """Test creating a new client via admin endpoint"""
        unique_email = f"test_client_{uuid.uuid4().hex[:8]}@example.com"
        
        response = requests.post(
            f"{BASE_URL}/api/admin/clients/create",
            json={
                "email": unique_email,
                "business_name": "Test Business Created by Admin",
                "business_type": "service",
                "tier": "starter",
                "notes": "Created via pytest"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Create client failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert data.get("status") == "created"
        assert data.get("email") == unique_email
        assert "temp_password" in data, "Response should include temp_password"
        assert "user_id" in data, "Response should include user_id"
        assert data.get("tier") == "starter"
        
        print(f"Client created: {unique_email} with temp password: {data.get('temp_password')}")
        
        # Store for cleanup
        self.__class__.created_user_id = data.get("user_id")
        self.__class__.created_email = unique_email
        self.__class__.created_password = data.get("temp_password")
    
    def test_create_client_duplicate_email(self, admin_token):
        """Test that duplicate email is rejected"""
        response = requests.post(
            f"{BASE_URL}/api/admin/clients/create",
            json={
                "email": ADMIN_EMAIL,  # Use existing admin email
                "business_name": "Duplicate Test",
                "business_type": "service",
                "tier": "starter"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 400, f"Should reject duplicate email: {response.text}"
        assert "already registered" in response.json().get("detail", "").lower()
        print("Duplicate email correctly rejected")
    
    def test_create_client_invalid_tier(self, admin_token):
        """Test that invalid tier is rejected"""
        response = requests.post(
            f"{BASE_URL}/api/admin/clients/create",
            json={
                "email": f"invalid_tier_{uuid.uuid4().hex[:8]}@example.com",
                "business_name": "Invalid Tier Test",
                "business_type": "service",
                "tier": "invalid_tier"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 400, f"Should reject invalid tier: {response.text}"
        print("Invalid tier correctly rejected")
    
    def test_create_client_invalid_business_type(self, admin_token):
        """Test that invalid business type is rejected"""
        response = requests.post(
            f"{BASE_URL}/api/admin/clients/create",
            json={
                "email": f"invalid_type_{uuid.uuid4().hex[:8]}@example.com",
                "business_name": "Invalid Type Test",
                "business_type": "invalid_type",
                "tier": "starter"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 400, f"Should reject invalid business type: {response.text}"
        print("Invalid business type correctly rejected")
    
    def test_create_client_requires_admin(self):
        """Test that non-admin cannot create clients"""
        # Try without auth
        response = requests.post(
            f"{BASE_URL}/api/admin/clients/create",
            json={
                "email": f"noauth_{uuid.uuid4().hex[:8]}@example.com",
                "business_name": "No Auth Test",
                "business_type": "service",
                "tier": "starter"
            }
        )
        
        assert response.status_code in [401, 403], f"Should require auth: {response.text}"
        print("Unauthenticated request correctly rejected")


class TestAdminCreatedClientLogin:
    """Tests for admin-created client login and access"""
    
    def test_admin_created_client_can_login(self):
        """Test that admin-created client can login with temp password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        
        assert response.status_code == 200, f"Client login failed: {response.text}"
        data = response.json()
        
        assert "access_token" in data or "token" in data, f"No token in response: {data}"
        assert "user" in data
        
        user = data["user"]
        # Verify onboarding_skipped flag is set
        assert user.get("onboarding_skipped") == True, "onboarding_skipped should be True"
        assert user.get("onboarding_complete") == False, "onboarding_complete should be False"
        
        print(f"Admin-created client logged in successfully")
        print(f"  - onboarding_skipped: {user.get('onboarding_skipped')}")
        print(f"  - onboarding_complete: {user.get('onboarding_complete')}")
        print(f"  - organization_status: {user.get('organization_status')}")
        
        self.__class__.client_token = data.get("access_token") or data.get("token")
    
    def test_admin_created_client_can_access_profile(self):
        """Test that admin-created client can access their profile (not forced to onboarding)"""
        token = getattr(self.__class__, 'client_token', None)
        if not token:
            pytest.skip("No client token available")
        
        response = requests.get(
            f"{BASE_URL}/api/client/profile",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Profile access failed: {response.text}"
        data = response.json()
        
        assert "user" in data
        print(f"Client can access profile: {data.get('user', {}).get('business_name')}")
    
    def test_admin_created_client_can_access_billing(self):
        """Test that admin-created client can access billing page"""
        token = getattr(self.__class__, 'client_token', None)
        if not token:
            pytest.skip("No client token available")
        
        response = requests.get(
            f"{BASE_URL}/api/client/invoices",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Billing access failed: {response.text}"
        print("Client can access billing endpoint")


class TestLogoUpload:
    """Tests for logo upload in onboarding"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Client login failed")
    
    def test_upload_logo_success(self, client_token):
        """Test uploading a logo via onboarding endpoint"""
        # Create a simple test image (1x1 pixel PNG)
        import base64
        # Minimal valid PNG (1x1 transparent pixel)
        png_data = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        )
        
        files = {
            'file': ('test_logo.png', png_data, 'image/png')
        }
        data = {
            'asset_type': 'logo'
        }
        
        response = requests.post(
            f"{BASE_URL}/api/onboarding/upload-asset",
            files=files,
            data=data,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Logo upload failed: {response.text}"
        result = response.json()
        
        # Verify response includes URL for frontend display
        assert result.get("status") == "uploaded"
        assert "url" in result, "Response should include url for frontend display"
        assert result.get("url").startswith("data:image/"), "URL should be a data URL"
        assert result.get("type") == "logo"
        
        print(f"Logo uploaded successfully")
        print(f"  - Asset ID: {result.get('asset_id')}")
        print(f"  - URL starts with: {result.get('url')[:50]}...")
    
    def test_upload_invalid_file_type(self, client_token):
        """Test that invalid file types are rejected"""
        files = {
            'file': ('test.txt', b'not an image', 'text/plain')
        }
        data = {
            'asset_type': 'logo'
        }
        
        response = requests.post(
            f"{BASE_URL}/api/onboarding/upload-asset",
            files=files,
            data=data,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 400, f"Should reject invalid file type: {response.text}"
        print("Invalid file type correctly rejected")
    
    def test_upload_requires_auth(self):
        """Test that upload requires authentication"""
        import base64
        png_data = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        )
        
        files = {
            'file': ('test_logo.png', png_data, 'image/png')
        }
        data = {
            'asset_type': 'logo'
        }
        
        response = requests.post(
            f"{BASE_URL}/api/onboarding/upload-asset",
            files=files,
            data=data
        )
        
        assert response.status_code in [401, 403], f"Should require auth: {response.text}"
        print("Unauthenticated upload correctly rejected")


class TestOnboardingStatus:
    """Tests for onboarding status endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Client login failed")
    
    def test_get_onboarding_status(self, client_token):
        """Test getting onboarding status"""
        response = requests.get(
            f"{BASE_URL}/api/onboarding/status",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Get status failed: {response.text}"
        data = response.json()
        
        print(f"Onboarding status: {data.get('status')}")
        print(f"Progress: {data.get('progress')}%")


class TestAdminClientsEndpoint:
    """Tests for admin clients list endpoint"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Admin login failed")
    
    def test_get_all_clients(self, admin_token):
        """Test getting all clients as admin"""
        response = requests.get(
            f"{BASE_URL}/api/admin/clients",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Get clients failed: {response.text}"
        data = response.json()
        
        assert "clients" in data
        clients = data["clients"]
        
        # Find the test admin-created client
        test_client = next((c for c in clients if c.get("email") == TEST_CLIENT_EMAIL), None)
        
        if test_client:
            print(f"Found test client: {test_client.get('business_name')}")
            print(f"  - onboarding_skipped: {test_client.get('onboarding_skipped')}")
            print(f"  - created_by_admin: {test_client.get('created_by_admin')}")
        
        print(f"Total clients: {len(clients)}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
