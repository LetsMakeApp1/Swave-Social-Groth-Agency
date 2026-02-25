"""
SWAVE Admin Panel Backend Tests
Tests admin authentication, dashboard, clients, content, and settings endpoints
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"

class TestAdminAuthentication:
    """Test admin login and authentication"""
    
    def test_admin_login_success(self):
        """Admin can login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["role"] == "admin", "User role should be admin"
        assert data["user"]["email"] == ADMIN_EMAIL
        print(f"✓ Admin login successful - role: {data['user']['role']}")
    
    def test_admin_login_invalid_credentials(self):
        """Admin login fails with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials correctly rejected")


class TestAdminDashboard:
    """Test admin dashboard stats endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_admin_stats_endpoint(self):
        """Admin stats endpoint returns dashboard metrics"""
        response = requests.get(f"{BASE_URL}/api/admin/stats", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify totals section
        assert "totals" in data, "Response should contain totals"
        assert "clients" in data["totals"], "Totals should contain clients count"
        assert "leads" in data["totals"], "Totals should contain leads count"
        assert "bookings" in data["totals"], "Totals should contain bookings count"
        assert "pending_messages" in data["totals"], "Totals should contain pending_messages count"
        
        # Verify client_status section
        assert "client_status" in data, "Response should contain client_status"
        assert "onboarding" in data["client_status"]
        assert "building" in data["client_status"]
        assert "live" in data["client_status"]
        
        # Verify content section
        assert "content" in data, "Response should contain content stats"
        assert "pending_review" in data["content"]
        assert "scheduled" in data["content"]
        
        print(f"✓ Admin stats: {data['totals']['clients']} clients, {data['totals']['leads']} leads")
    
    def test_admin_stats_requires_auth(self):
        """Admin stats endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/stats")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Admin stats correctly requires authentication")


class TestAdminClients:
    """Test admin client management endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_all_clients(self):
        """Admin can get list of all clients"""
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "clients" in data, "Response should contain clients array"
        assert isinstance(data["clients"], list), "Clients should be a list"
        
        # If there are clients, verify structure
        if len(data["clients"]) > 0:
            client = data["clients"][0]
            assert "id" in client, "Client should have id"
            assert "email" in client, "Client should have email"
            assert "business_name" in client, "Client should have business_name"
            print(f"✓ Got {len(data['clients'])} clients")
        else:
            print("✓ Clients endpoint works (no clients yet)")
    
    def test_get_all_leads(self):
        """Admin can get list of all leads"""
        response = requests.get(f"{BASE_URL}/api/admin/leads", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "leads" in data, "Response should contain leads array"
        print(f"✓ Got {len(data['leads'])} leads")
    
    def test_get_all_bookings(self):
        """Admin can get list of all bookings"""
        response = requests.get(f"{BASE_URL}/api/admin/bookings", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "bookings" in data, "Response should contain bookings array"
        print(f"✓ Got {len(data['bookings'])} bookings")
    
    def test_get_all_messages(self):
        """Admin can get all support messages"""
        response = requests.get(f"{BASE_URL}/api/admin/messages", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "messages" in data, "Response should contain messages array"
        print(f"✓ Got {len(data['messages'])} messages")


class TestAdminContent:
    """Test admin content management endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token and create test client"""
        # Admin login
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Create a test client for content tests
        test_email = f"TEST_content_client_{uuid.uuid4().hex[:8]}@test.com"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "business_name": "TEST Content Client"
        })
        if reg_response.status_code == 200:
            self.test_client_id = reg_response.json()["user"]["id"]
            self.test_client_email = test_email
        else:
            # Use a fallback client ID
            self.test_client_id = "test-client-id"
            self.test_client_email = test_email
    
    def test_get_all_content(self):
        """Admin can get all content posts"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "posts" in data, "Response should contain posts array"
        print(f"✓ Got {len(data['posts'])} content posts")
    
    def test_create_content_post(self):
        """Admin can create a content post for a client"""
        post_data = {
            "client_id": self.test_client_id,
            "title": "TEST Post - Instagram Promo",
            "content": "Check out our amazing services! #swave #growth",
            "platform": "instagram",
            "status": "draft",
            "scheduled_date": "2025-02-01T10:00:00Z",
            "media_urls": []
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content", 
                                headers=self.headers, json=post_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain post id"
        assert data["title"] == post_data["title"]
        assert data["platform"] == "instagram"
        assert data["status"] == "draft"
        
        self.created_post_id = data["id"]
        print(f"✓ Created content post: {data['id']}")
        
        # Verify post was created by fetching all content
        verify_response = requests.get(f"{BASE_URL}/api/admin/content", headers=self.headers)
        posts = verify_response.json()["posts"]
        created_post = next((p for p in posts if p["id"] == data["id"]), None)
        assert created_post is not None, "Created post should be in content list"
        print("✓ Verified post exists in content list")
    
    def test_update_content_post_status(self):
        """Admin can update content post status"""
        # First create a post
        post_data = {
            "client_id": self.test_client_id,
            "title": "TEST Post for Status Update",
            "content": "Test content",
            "platform": "facebook",
            "status": "draft"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", 
                                       headers=self.headers, json=post_data)
        post_id = create_response.json()["id"]
        
        # Update status to pending_review
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}",
                                      headers=self.headers, 
                                      json={"status": "pending_review"})
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        
        # Verify update
        verify_response = requests.get(f"{BASE_URL}/api/admin/content", headers=self.headers)
        posts = verify_response.json()["posts"]
        updated_post = next((p for p in posts if p["id"] == post_id), None)
        assert updated_post["status"] == "pending_review", "Post status should be updated"
        print(f"✓ Updated post status to pending_review")
    
    def test_delete_content_post(self):
        """Admin can delete a content post"""
        # First create a post
        post_data = {
            "client_id": self.test_client_id,
            "title": "TEST Post to Delete",
            "content": "This will be deleted",
            "platform": "tiktok",
            "status": "draft"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", 
                                       headers=self.headers, json=post_data)
        post_id = create_response.json()["id"]
        
        # Delete the post
        delete_response = requests.delete(f"{BASE_URL}/api/admin/content/{post_id}",
                                         headers=self.headers)
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        # Verify deletion
        verify_response = requests.get(f"{BASE_URL}/api/admin/content", headers=self.headers)
        posts = verify_response.json()["posts"]
        deleted_post = next((p for p in posts if p["id"] == post_id), None)
        assert deleted_post is None, "Deleted post should not be in content list"
        print(f"✓ Deleted content post successfully")


class TestClientContentApproval:
    """Test client-side content approval flow"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup admin and test client"""
        # Admin login
        admin_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.admin_token = admin_response.json()["access_token"]
        self.admin_headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        # Create test client
        self.test_email = f"TEST_approval_{uuid.uuid4().hex[:8]}@test.com"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": self.test_email,
            "password": "testpass123",
            "business_name": "TEST Approval Client"
        })
        
        if reg_response.status_code == 200:
            self.client_id = reg_response.json()["user"]["id"]
            self.client_token = reg_response.json()["access_token"]
            self.client_headers = {"Authorization": f"Bearer {self.client_token}"}
        else:
            pytest.skip("Could not create test client")
    
    def test_client_can_view_their_content(self):
        """Client can view content assigned to them"""
        response = requests.get(f"{BASE_URL}/api/client/content", headers=self.client_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "posts" in data, "Response should contain posts array"
        print(f"✓ Client can view their content ({len(data['posts'])} posts)")
    
    def test_client_can_approve_post(self):
        """Client can approve a pending post"""
        # Admin creates a post for the client
        post_data = {
            "client_id": self.client_id,
            "title": "TEST Post for Client Approval",
            "content": "Please approve this post!",
            "platform": "instagram",
            "status": "pending_review"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", 
                                       headers=self.admin_headers, json=post_data)
        post_id = create_response.json()["id"]
        
        # Client approves the post
        approve_response = requests.post(f"{BASE_URL}/api/client/content/{post_id}/approve",
                                        headers=self.client_headers)
        assert approve_response.status_code == 200, f"Expected 200, got {approve_response.status_code}: {approve_response.text}"
        
        data = approve_response.json()
        assert data["status"] == "approved", "Response should confirm approval"
        print(f"✓ Client approved post successfully")
        
        # Verify post status changed
        content_response = requests.get(f"{BASE_URL}/api/client/content", headers=self.client_headers)
        posts = content_response.json()["posts"]
        approved_post = next((p for p in posts if p["id"] == post_id), None)
        assert approved_post is not None, "Post should exist"
        assert approved_post["status"] == "approved", "Post status should be approved"
        print("✓ Verified post status is approved")
    
    def test_client_can_request_changes(self):
        """Client can request changes with feedback"""
        # Admin creates a post for the client
        post_data = {
            "client_id": self.client_id,
            "title": "TEST Post for Feedback",
            "content": "Original content",
            "platform": "facebook",
            "status": "pending_review"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", 
                                       headers=self.admin_headers, json=post_data)
        post_id = create_response.json()["id"]
        
        # Client requests changes
        feedback_response = requests.post(f"{BASE_URL}/api/client/content/{post_id}/feedback",
                                         headers=self.client_headers,
                                         json={"feedback": "Please change the image and add more hashtags"})
        assert feedback_response.status_code == 200, f"Expected 200, got {feedback_response.status_code}: {feedback_response.text}"
        
        data = feedback_response.json()
        assert data["status"] == "feedback_submitted", "Response should confirm feedback submitted"
        print(f"✓ Client submitted feedback successfully")


class TestAdminQuizResults:
    """Test admin quiz results endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_all_quiz_results(self):
        """Admin can get all quiz results"""
        response = requests.get(f"{BASE_URL}/api/admin/quiz-results", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "results" in data, "Response should contain results array"
        print(f"✓ Got {len(data['results'])} quiz results")


class TestPricingTiers:
    """Test pricing tiers endpoint (used by Settings tab)"""
    
    def test_get_pricing_tiers(self):
        """Can get pricing tiers without auth"""
        response = requests.get(f"{BASE_URL}/api/pricing/tiers")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify all tiers exist
        assert "starter" in data, "Should have starter tier"
        assert "growth" in data, "Should have growth tier"
        assert "scale" in data, "Should have scale tier"
        
        # Verify starter tier structure
        starter = data["starter"]
        assert starter["name"] == "Rapid Launch"
        assert "monthly_cost" in starter
        assert "features" in starter
        
        # Verify growth tier
        growth = data["growth"]
        assert growth["name"] == "Growth Business"
        
        # Verify scale tier
        scale = data["scale"]
        assert scale["name"] == "Premium Brand"
        
        print(f"✓ Pricing tiers: Starter ${starter['monthly_cost']}/mo, Growth ${growth['monthly_cost']}/mo, Scale ${scale['monthly_cost']}/mo")


class TestClientStatusUpdate:
    """Test admin client status update"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token and create test client"""
        # Admin login
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Create test client
        test_email = f"TEST_status_{uuid.uuid4().hex[:8]}@test.com"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "business_name": "TEST Status Client"
        })
        if reg_response.status_code == 200:
            self.test_client_id = reg_response.json()["user"]["id"]
    
    def test_update_client_status(self):
        """Admin can update client status"""
        if not hasattr(self, 'test_client_id'):
            pytest.skip("No test client available")
        
        # Update to onboarding
        response = requests.put(
            f"{BASE_URL}/api/admin/clients/{self.test_client_id}/status?status=onboarding",
            headers=self.headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["new_status"] == "onboarding"
        print("✓ Updated client status to onboarding")
        
        # Update to building
        response = requests.put(
            f"{BASE_URL}/api/admin/clients/{self.test_client_id}/status?status=building",
            headers=self.headers
        )
        assert response.status_code == 200
        assert response.json()["new_status"] == "building"
        print("✓ Updated client status to building")
        
        # Update to live
        response = requests.put(
            f"{BASE_URL}/api/admin/clients/{self.test_client_id}/status?status=live",
            headers=self.headers
        )
        assert response.status_code == 200
        assert response.json()["new_status"] == "live"
        print("✓ Updated client status to live")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
