"""
Test Draft Preview Feature for Public Site CMS
Tests admin-only draft preview links for all CMS-managed public pages
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com')

class TestDraftPreviewBackend:
    """Backend API tests for draft preview feature"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup admin authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200, f"Admin login failed: {login_response.text}"
        self.token = login_response.json().get("access_token")
        self.auth_headers = {"Authorization": f"Bearer {self.token}"}
    
    # ===== HOMEPAGE DRAFT PREVIEW =====
    def test_admin_homepage_draft_endpoint(self):
        """Test admin can access homepage draft content"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/homepage",
            headers=self.auth_headers
        )
        assert response.status_code == 200, f"Failed to get homepage draft: {response.text}"
        data = response.json()
        assert "draft" in data, "Response should contain 'draft' field"
        assert "published" in data or "published_at" in data, "Response should contain published info"
        print(f"✓ Homepage draft endpoint returns draft content")
    
    def test_public_homepage_endpoint(self):
        """Test public homepage endpoint returns published content"""
        response = self.session.get(f"{BASE_URL}/api/public-site/homepage")
        assert response.status_code == 200, f"Failed to get public homepage: {response.text}"
        data = response.json()
        assert "content" in data, "Public endpoint should return 'content' field"
        print(f"✓ Public homepage endpoint returns published content")
    
    # ===== SERVICES DRAFT PREVIEW =====
    def test_admin_services_draft_endpoint(self):
        """Test admin can access services draft content"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/services",
            headers=self.auth_headers
        )
        assert response.status_code == 200, f"Failed to get services draft: {response.text}"
        data = response.json()
        assert "draft" in data, "Response should contain 'draft' field"
        print(f"✓ Services draft endpoint returns draft content")
    
    def test_public_services_endpoint(self):
        """Test public services endpoint returns published content"""
        response = self.session.get(f"{BASE_URL}/api/public-site/services")
        assert response.status_code == 200, f"Failed to get public services: {response.text}"
        data = response.json()
        assert "content" in data, "Public endpoint should return 'content' field"
        print(f"✓ Public services endpoint returns published content")
    
    # ===== BOOK A CALL DRAFT PREVIEW =====
    def test_admin_book_call_draft_endpoint(self):
        """Test admin can access book-call draft content"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/book-call",
            headers=self.auth_headers
        )
        assert response.status_code == 200, f"Failed to get book-call draft: {response.text}"
        data = response.json()
        assert "draft" in data, "Response should contain 'draft' field"
        print(f"✓ Book-call draft endpoint returns draft content")
    
    def test_public_book_call_endpoint(self):
        """Test public book-call endpoint returns published content"""
        response = self.session.get(f"{BASE_URL}/api/public-site/book-call")
        assert response.status_code == 200, f"Failed to get public book-call: {response.text}"
        data = response.json()
        assert "content" in data, "Public endpoint should return 'content' field"
        print(f"✓ Public book-call endpoint returns published content")
    
    # ===== ASSESSMENT FUNNEL (START) DRAFT PREVIEW =====
    def test_admin_start_draft_endpoint(self):
        """Test admin can access start/assessment draft content"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/start",
            headers=self.auth_headers
        )
        assert response.status_code == 200, f"Failed to get start draft: {response.text}"
        data = response.json()
        assert "draft" in data, "Response should contain 'draft' field"
        print(f"✓ Start/assessment draft endpoint returns draft content")
    
    def test_public_start_endpoint(self):
        """Test public start endpoint returns published content"""
        response = self.session.get(f"{BASE_URL}/api/public-site/start")
        assert response.status_code == 200, f"Failed to get public start: {response.text}"
        data = response.json()
        assert "content" in data, "Public endpoint should return 'content' field"
        print(f"✓ Public start endpoint returns published content")
    
    # ===== UNAUTHORIZED ACCESS TESTS =====
    def test_unauthorized_homepage_draft_access(self):
        """Test that unauthenticated users cannot access draft endpoints"""
        response = requests.get(f"{BASE_URL}/api/admin/public-site/homepage")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Unauthorized access to homepage draft blocked")
    
    def test_unauthorized_services_draft_access(self):
        """Test that unauthenticated users cannot access services draft"""
        response = requests.get(f"{BASE_URL}/api/admin/public-site/services")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Unauthorized access to services draft blocked")
    
    def test_unauthorized_book_call_draft_access(self):
        """Test that unauthenticated users cannot access book-call draft"""
        response = requests.get(f"{BASE_URL}/api/admin/public-site/book-call")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Unauthorized access to book-call draft blocked")
    
    def test_unauthorized_start_draft_access(self):
        """Test that unauthenticated users cannot access start draft"""
        response = requests.get(f"{BASE_URL}/api/admin/public-site/start")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Unauthorized access to start draft blocked")
    
    # ===== SAVE/PUBLISH/ROLLBACK REGRESSION TESTS =====
    def test_save_draft_homepage(self):
        """Test save draft functionality still works for homepage"""
        # First get current draft
        get_response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/homepage",
            headers=self.auth_headers
        )
        assert get_response.status_code == 200
        current_draft = get_response.json().get("draft", {})
        
        # Save draft (no changes, just verify endpoint works)
        save_response = self.session.put(
            f"{BASE_URL}/api/admin/public-site/homepage/draft",
            headers=self.auth_headers,
            json={"content": current_draft}
        )
        assert save_response.status_code == 200, f"Save draft failed: {save_response.text}"
        print(f"✓ Save draft for homepage works")
    
    def test_save_draft_book_call(self):
        """Test save draft functionality still works for book-call"""
        get_response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/book-call",
            headers=self.auth_headers
        )
        assert get_response.status_code == 200
        current_draft = get_response.json().get("draft", {})
        
        save_response = self.session.put(
            f"{BASE_URL}/api/admin/public-site/book-call/draft",
            headers=self.auth_headers,
            json={"content": current_draft}
        )
        assert save_response.status_code == 200, f"Save draft failed: {save_response.text}"
        print(f"✓ Save draft for book-call works")
    
    def test_save_draft_start(self):
        """Test save draft functionality still works for start/assessment"""
        get_response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/start",
            headers=self.auth_headers
        )
        assert get_response.status_code == 200
        current_draft = get_response.json().get("draft", {})
        
        save_response = self.session.put(
            f"{BASE_URL}/api/admin/public-site/start/draft",
            headers=self.auth_headers,
            json={"content": current_draft}
        )
        assert save_response.status_code == 200, f"Save draft failed: {save_response.text}"
        print(f"✓ Save draft for start/assessment works")


class TestDraftPreviewContent:
    """Test that draft content structure is correct for preview rendering"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup admin authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200
        self.token = login_response.json().get("access_token")
        self.auth_headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_homepage_draft_has_required_sections(self):
        """Test homepage draft has all required sections for preview"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/homepage",
            headers=self.auth_headers
        )
        assert response.status_code == 200
        draft = response.json().get("draft", {})
        
        # Check for key sections
        expected_sections = ["hero", "header"]
        for section in expected_sections:
            assert section in draft or draft.get(section) is not None, f"Missing section: {section}"
        print(f"✓ Homepage draft has required sections")
    
    def test_book_call_draft_has_required_sections(self):
        """Test book-call draft has all required sections for preview"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/book-call",
            headers=self.auth_headers
        )
        assert response.status_code == 200
        draft = response.json().get("draft", {})
        
        # Check for key sections
        expected_sections = ["hero", "expectations", "scheduler", "form"]
        for section in expected_sections:
            assert section in draft or draft.get(section) is not None, f"Missing section: {section}"
        print(f"✓ Book-call draft has required sections")
    
    def test_start_draft_has_required_sections(self):
        """Test start/assessment draft has all required sections for preview"""
        response = self.session.get(
            f"{BASE_URL}/api/admin/public-site/start",
            headers=self.auth_headers
        )
        assert response.status_code == 200
        draft = response.json().get("draft", {})
        
        # Check for key sections
        expected_sections = ["start_page", "assessment_intro"]
        for section in expected_sections:
            assert section in draft or draft.get(section) is not None, f"Missing section: {section}"
        print(f"✓ Start/assessment draft has required sections")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
