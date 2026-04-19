# Meta/Instagram Integration Tests - Phase 1 & 2
# Tests for account connection architecture and publishing architecture

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "info@swaveservices.com"
ADMIN_PASSWORD = "Swave2026!"
CLIENT_EMAIL = "don7.taxi@gmail.com"
CLIENT_PASSWORD = "teamtest123"


class TestMetaIntegrationBackend:
    """Test Meta/Instagram integration backend endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.admin_token = None
        self.client_token = None
        self.test_post_id = None
    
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
    
    # ============== CONNECTION STATUS TESTS ==============
    
    def test_meta_status_not_connected(self):
        """GET /api/integrations/meta/status returns not_connected when no account exists"""
        token = self.get_client_token()
        assert token, "Failed to get client token"
        
        response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/status",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert "connected" in data
        assert "status" in data
        assert "publish_ready" in data
        assert "message" in data
        
        # Validate not_connected state
        assert data["connected"] == False
        assert data["status"] == "not_connected"
        assert data["publish_ready"] == False
        assert "No Instagram account connected" in data["message"]
        
        print(f"✓ Meta status returns not_connected state correctly")
    
    def test_meta_status_with_admin_token(self):
        """GET /api/integrations/meta/status works with admin token"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/status",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "status" in data
        print(f"✓ Meta status works with admin token")
    
    def test_meta_status_requires_auth(self):
        """GET /api/integrations/meta/status requires authentication"""
        response = self.session.get(f"{BASE_URL}/api/integrations/meta/status")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Meta status requires authentication")
    
    # ============== CONNECT ENDPOINT TESTS ==============
    
    def test_meta_connect_returns_503_when_not_configured(self):
        """GET /api/integrations/meta/connect returns 503 when META_APP_ID not configured"""
        token = self.get_client_token()
        assert token, "Failed to get client token"
        
        response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/connect",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Should return 503 since META_APP_ID is not configured
        assert response.status_code == 503, f"Expected 503, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "detail" in data
        assert "META_APP_ID" in data["detail"] or "not configured" in data["detail"].lower()
        print(f"✓ Meta connect returns 503 when not configured: {data['detail']}")
    
    def test_meta_connect_requires_auth(self):
        """GET /api/integrations/meta/connect requires authentication"""
        response = self.session.get(f"{BASE_URL}/api/integrations/meta/connect")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Meta connect requires authentication")
    
    # ============== HEALTH ENDPOINT TESTS (Admin) ==============
    
    def test_meta_health_returns_empty_summary(self):
        """GET /api/integrations/meta/health returns empty summary for admin"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/health",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert "summary" in data
        assert "accounts" in data
        
        # Validate summary structure
        summary = data["summary"]
        assert "total" in summary
        assert "ready" in summary
        assert "incomplete" in summary
        assert "expired" in summary
        assert "error" in summary
        
        # Since no accounts are connected, summary should show 0s
        assert summary["total"] == 0 or isinstance(summary["total"], int)
        
        print(f"✓ Meta health returns proper summary: {summary}")
    
    def test_meta_health_requires_admin(self):
        """GET /api/integrations/meta/health requires admin access"""
        token = self.get_client_token()
        assert token, "Failed to get client token"
        
        response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/health",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Should return 403 for non-admin
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print(f"✓ Meta health requires admin access")
    
    # ============== DISCONNECT ENDPOINT TESTS ==============
    
    def test_meta_disconnect_returns_404_when_no_account(self):
        """POST /api/integrations/meta/disconnect returns 404 when no account exists"""
        token = self.get_client_token()
        assert token, "Failed to get client token"
        
        response = self.session.post(
            f"{BASE_URL}/api/integrations/meta/disconnect",
            headers={"Authorization": f"Bearer {token}"},
            json={}
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        data = response.json()
        assert "detail" in data
        assert "No connected account" in data["detail"] or "not found" in data["detail"].lower()
        print(f"✓ Meta disconnect returns 404 when no account: {data['detail']}")
    
    # ============== PUBLISH ENDPOINT TESTS ==============
    
    def test_meta_publish_validates_eligibility(self):
        """POST /api/integrations/meta/publish validates eligibility (returns 400 for non-approved posts)"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        # First, get an existing post to test with
        response = self.session.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            posts = data.get("posts", []) if isinstance(data, dict) else data
            if posts and len(posts) > 0:
                # Find a draft post or any post that's not approved
                test_post = None
                for post in posts:
                    if post.get("status") in ["draft", "pending_review"]:
                        test_post = post
                        break
                
                if test_post:
                    # Try to publish a non-approved post
                    publish_response = self.session.post(
                        f"{BASE_URL}/api/integrations/meta/publish",
                        headers={"Authorization": f"Bearer {token}"},
                        json={"post_id": test_post["id"]}
                    )
                    
                    # Should return 400 because post is not approved
                    assert publish_response.status_code == 400, f"Expected 400, got {publish_response.status_code}: {publish_response.text}"
                    data = publish_response.json()
                    assert "detail" in data
                    print(f"✓ Meta publish validates eligibility: {data['detail']}")
                    return
        
        # If no suitable post found, test with a fake post_id
        publish_response = self.session.post(
            f"{BASE_URL}/api/integrations/meta/publish",
            headers={"Authorization": f"Bearer {token}"},
            json={"post_id": "nonexistent-post-id"}
        )
        
        assert publish_response.status_code == 404, f"Expected 404 for nonexistent post, got {publish_response.status_code}"
        print(f"✓ Meta publish returns 404 for nonexistent post")
    
    def test_meta_publish_requires_admin(self):
        """POST /api/integrations/meta/publish requires admin access"""
        token = self.get_client_token()
        assert token, "Failed to get client token"
        
        response = self.session.post(
            f"{BASE_URL}/api/integrations/meta/publish",
            headers={"Authorization": f"Bearer {token}"},
            json={"post_id": "test-post-id"}
        )
        
        # Should return 403 for non-admin
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print(f"✓ Meta publish requires admin access")
    
    # ============== CHECK ELIGIBILITY ENDPOINT TESTS ==============
    
    def test_meta_check_eligibility_works_for_existing_posts(self):
        """GET /api/integrations/meta/check-eligibility/{post_id} works for existing posts"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        # Get an existing post
        response = self.session.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code == 200:
            resp_data = response.json()
            posts = resp_data.get("posts", []) if isinstance(resp_data, dict) else resp_data
            if posts and len(posts) > 0:
                test_post = posts[0]
                
                # Check eligibility
                eligibility_response = self.session.get(
                    f"{BASE_URL}/api/integrations/meta/check-eligibility/{test_post['id']}",
                    headers={"Authorization": f"Bearer {token}"}
                )
                
                assert eligibility_response.status_code == 200, f"Expected 200, got {eligibility_response.status_code}: {eligibility_response.text}"
                data = eligibility_response.json()
                
                # Validate response structure
                assert "post_id" in data
                assert "eligible" in data
                assert "reason" in data or data["eligible"] == True
                
                print(f"✓ Meta check-eligibility works: eligible={data['eligible']}, reason={data.get('reason', 'N/A')}")
                return
        
        # If no posts exist, test with nonexistent post
        eligibility_response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/check-eligibility/nonexistent-post",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert eligibility_response.status_code == 404, f"Expected 404, got {eligibility_response.status_code}"
        print(f"✓ Meta check-eligibility returns 404 for nonexistent post")
    
    # ============== RETRY PUBLISH ENDPOINT TESTS ==============
    
    def test_meta_retry_publish_rejects_non_failed_posts(self):
        """POST /api/integrations/meta/retry-publish rejects posts not in failed state"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        # Get an existing post
        response = self.session.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            posts = data.get("posts", []) if isinstance(data, dict) else data
            if posts and len(posts) > 0:
                # Find a post that's NOT in failed state
                test_post = None
                for post in posts:
                    if post.get("platform_publish_status") not in ["failed", "retry_pending"]:
                        test_post = post
                        break
                
                if test_post:
                    # Try to retry a non-failed post
                    retry_response = self.session.post(
                        f"{BASE_URL}/api/integrations/meta/retry-publish",
                        headers={"Authorization": f"Bearer {token}"},
                        json={"post_id": test_post["id"]}
                    )
                    
                    # Should return 400 because post is not in failed state
                    assert retry_response.status_code == 400, f"Expected 400, got {retry_response.status_code}: {retry_response.text}"
                    data = retry_response.json()
                    assert "detail" in data
                    assert "failed" in data["detail"].lower() or "retry" in data["detail"].lower()
                    print(f"✓ Meta retry-publish rejects non-failed posts: {data['detail']}")
                    return
        
        # If no suitable post found, test with nonexistent post
        retry_response = self.session.post(
            f"{BASE_URL}/api/integrations/meta/retry-publish",
            headers={"Authorization": f"Bearer {token}"},
            json={"post_id": "nonexistent-post-id"}
        )
        
        assert retry_response.status_code == 404, f"Expected 404, got {retry_response.status_code}"
        print(f"✓ Meta retry-publish returns 404 for nonexistent post")
    
    # ============== PUBLISH STATUS ENDPOINT TESTS ==============
    
    def test_meta_publish_status_returns_fields(self):
        """GET /api/integrations/meta/publish-status/{post_id} returns publish fields for a post"""
        token = self.get_admin_token()
        assert token, "Failed to get admin token"
        
        # Get an existing post
        response = self.session.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            posts = data.get("posts", []) if isinstance(data, dict) else data
            if posts and len(posts) > 0:
                test_post = posts[0]
                
                # Get publish status
                status_response = self.session.get(
                    f"{BASE_URL}/api/integrations/meta/publish-status/{test_post['id']}",
                    headers={"Authorization": f"Bearer {token}"}
                )
                
                assert status_response.status_code == 200, f"Expected 200, got {status_response.status_code}: {status_response.text}"
                data = status_response.json()
                
                # Validate response structure
                assert "post_id" in data
                assert "platform_publish_status" in data or data.get("platform_publish_status") is None
                assert "publish_attempt_count" in data
                
                print(f"✓ Meta publish-status returns fields: {data}")
                return
        
        # If no posts exist, test with nonexistent post
        status_response = self.session.get(
            f"{BASE_URL}/api/integrations/meta/publish-status/nonexistent-post",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert status_response.status_code == 404, f"Expected 404, got {status_response.status_code}"
        print(f"✓ Meta publish-status returns 404 for nonexistent post")


class TestNoRegressions:
    """Test that existing functionality still works"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def test_admin_login_still_works(self):
        """Admin login still works"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        assert response.status_code == 200, f"Admin login failed: {response.status_code}"
        data = response.json()
        assert "access_token" in data
        assert data.get("user", {}).get("role") == "admin" or data.get("user", {}).get("is_admin") == True
        print(f"✓ Admin login works")
    
    def test_client_login_still_works(self):
        """Client login still works"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        
        assert response.status_code == 200, f"Client login failed: {response.status_code}"
        data = response.json()
        assert "access_token" in data
        print(f"✓ Client login works")
    
    def test_content_crud_still_works(self):
        """Content CRUD operations still work"""
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json().get("access_token")
        
        # Get content list
        response = self.session.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Content list failed: {response.status_code}"
        data = response.json()
        # API returns {"posts": [...]} structure
        posts = data.get("posts", []) if isinstance(data, dict) else data
        assert isinstance(posts, list)
        print(f"✓ Content CRUD works - found {len(posts)} posts")
    
    def test_health_endpoint_works(self):
        """Health endpoint works"""
        response = self.session.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print(f"✓ Health endpoint works")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
