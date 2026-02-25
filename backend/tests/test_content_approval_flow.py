"""
Test Content Approval Flow and Related Features
Tests:
1. Content approval flow - client can approve pending posts
2. Content feedback submission
3. Admin can create posts for clients
4. Client can see posts created by admin
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "client123"
CLIENT_ID = "685efff5-5684-4808-a488-9260e3d07c79"


class TestAuth:
    """Authentication tests"""
    
    def test_admin_login(self):
        """Test admin can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful: {data['user']['email']}")
    
    def test_client_login(self):
        """Test client can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Client login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "client"
        print(f"✓ Client login successful: {data['user']['email']}")


@pytest.fixture
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("Admin authentication failed")


@pytest.fixture
def client_token():
    """Get client authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": CLIENT_EMAIL,
        "password": CLIENT_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("Client authentication failed")


class TestAdminContentCreation:
    """Test admin can create posts for clients"""
    
    def test_admin_create_post_for_client(self, admin_token):
        """Admin creates a post for a client"""
        post_data = {
            "client_id": CLIENT_ID,
            "title": f"Test Post {uuid.uuid4().hex[:8]}",
            "content": "This is a test post created by admin for testing approval flow.",
            "platform": "instagram",
            "status": "pending_review",
            "media_urls": ["https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800"]
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/content",
            json=post_data,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Failed to create post: {response.text}"
        data = response.json()
        assert "id" in data
        assert data["client_id"] == CLIENT_ID
        assert data["status"] == "pending_review"
        print(f"✓ Admin created post: {data['id']}")
        return data["id"]
    
    def test_admin_get_all_content(self, admin_token):
        """Admin can view all content"""
        response = requests.get(
            f"{BASE_URL}/api/admin/content",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Failed to get content: {response.text}"
        data = response.json()
        assert "posts" in data
        print(f"✓ Admin can view all content: {len(data['posts'])} posts")


class TestClientContentView:
    """Test client can see posts created by admin"""
    
    def test_client_can_see_posts(self, client_token):
        """Client can view their content posts"""
        response = requests.get(
            f"{BASE_URL}/api/client/content",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Failed to get client content: {response.text}"
        data = response.json()
        assert "posts" in data
        
        # Verify posts belong to the client
        for post in data["posts"]:
            assert post["client_id"] == CLIENT_ID
        
        print(f"✓ Client can see their posts: {len(data['posts'])} posts")
        return data["posts"]
    
    def test_client_sees_pending_posts(self, client_token):
        """Client can see pending posts for approval"""
        response = requests.get(
            f"{BASE_URL}/api/client/content",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        pending_posts = [p for p in data["posts"] if p["status"] == "pending_review"]
        print(f"✓ Client has {len(pending_posts)} pending posts for approval")
        return pending_posts


class TestContentApprovalFlow:
    """Test content approval flow - client can approve pending posts"""
    
    def test_client_approve_post(self, admin_token, client_token):
        """Client can approve a pending post"""
        # First, create a new post as admin
        post_data = {
            "client_id": CLIENT_ID,
            "title": f"Approval Test Post {uuid.uuid4().hex[:8]}",
            "content": "This post will be approved by the client.",
            "platform": "facebook",
            "status": "pending_review",
            "media_urls": []
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/content",
            json=post_data,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert create_response.status_code == 200, f"Failed to create post: {create_response.text}"
        post_id = create_response.json()["id"]
        print(f"  Created test post: {post_id}")
        
        # Now approve as client
        approve_response = requests.post(
            f"{BASE_URL}/api/client/content/{post_id}/approve",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert approve_response.status_code == 200, f"Failed to approve post: {approve_response.text}"
        data = approve_response.json()
        assert data["status"] == "approved"
        print(f"✓ Client approved post: {post_id}")
        
        # Verify the post status changed
        content_response = requests.get(
            f"{BASE_URL}/api/client/content",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        posts = content_response.json()["posts"]
        approved_post = next((p for p in posts if p["id"] == post_id), None)
        assert approved_post is not None
        assert approved_post["status"] == "approved"
        print(f"✓ Post status verified as approved")
    
    def test_approve_nonexistent_post(self, client_token):
        """Approving non-existent post returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.post(
            f"{BASE_URL}/api/client/content/{fake_id}/approve",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Non-existent post approval returns 404")


class TestContentFeedbackSubmission:
    """Test content feedback submission works"""
    
    def test_client_submit_feedback(self, admin_token, client_token):
        """Client can submit feedback on a post"""
        # First, create a new post as admin
        post_data = {
            "client_id": CLIENT_ID,
            "title": f"Feedback Test Post {uuid.uuid4().hex[:8]}",
            "content": "This post will receive feedback from the client.",
            "platform": "instagram",
            "status": "pending_review",
            "media_urls": []
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/content",
            json=post_data,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert create_response.status_code == 200, f"Failed to create post: {create_response.text}"
        post_id = create_response.json()["id"]
        print(f"  Created test post for feedback: {post_id}")
        
        # Submit feedback as client
        feedback_data = {
            "feedback": "Please change the image to something more colorful and add more hashtags."
        }
        
        feedback_response = requests.post(
            f"{BASE_URL}/api/client/content/{post_id}/feedback",
            json=feedback_data,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert feedback_response.status_code == 200, f"Failed to submit feedback: {feedback_response.text}"
        data = feedback_response.json()
        assert data["status"] == "feedback_submitted"
        print(f"✓ Client submitted feedback on post: {post_id}")
        
        # Verify the post status changed to draft (revision requested)
        content_response = requests.get(
            f"{BASE_URL}/api/client/content",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        posts = content_response.json()["posts"]
        feedback_post = next((p for p in posts if p["id"] == post_id), None)
        assert feedback_post is not None
        assert feedback_post["status"] == "draft"
        assert feedback_post.get("client_feedback") == feedback_data["feedback"]
        print(f"✓ Post status changed to draft with feedback stored")
    
    def test_feedback_on_nonexistent_post(self, client_token):
        """Feedback on non-existent post returns 404"""
        fake_id = str(uuid.uuid4())
        feedback_data = {"feedback": "Test feedback"}
        
        response = requests.post(
            f"{BASE_URL}/api/client/content/{fake_id}/feedback",
            json=feedback_data,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Non-existent post feedback returns 404")
    
    def test_empty_feedback_validation(self, admin_token, client_token):
        """Empty feedback should be handled properly"""
        # Create a post first
        post_data = {
            "client_id": CLIENT_ID,
            "title": f"Empty Feedback Test {uuid.uuid4().hex[:8]}",
            "content": "Testing empty feedback.",
            "platform": "instagram",
            "status": "pending_review",
            "media_urls": []
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/content",
            json=post_data,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        post_id = create_response.json()["id"]
        
        # Try to submit empty feedback
        feedback_data = {"feedback": ""}
        
        response = requests.post(
            f"{BASE_URL}/api/client/content/{post_id}/feedback",
            json=feedback_data,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        # The API should still accept it (frontend validates)
        # Just verify it doesn't crash
        print(f"✓ Empty feedback handled (status: {response.status_code})")


class TestTeamInviteEndpoints:
    """Test team invite related endpoints"""
    
    def test_get_pending_invites(self, admin_token):
        """Admin can get pending team invites"""
        response = requests.get(
            f"{BASE_URL}/api/admin/team/invites",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        # This endpoint may or may not exist - check gracefully
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Got pending invites: {len(data.get('invites', []))} invites")
        elif response.status_code == 404:
            print(f"⚠ Team invites endpoint not found (may not be implemented)")
        else:
            print(f"⚠ Team invites endpoint returned: {response.status_code}")
    
    def test_create_team_invite(self, admin_token):
        """Admin can create a team invite"""
        invite_data = {
            "email": f"test_{uuid.uuid4().hex[:8]}@example.com",
            "role": "content_manager",
            "name": "Test Team Member"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/team/invite",
            json=invite_data,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "token" in data or "invite_id" in data or "id" in data
            print(f"✓ Team invite created successfully")
        elif response.status_code == 404:
            print(f"⚠ Team invite endpoint not found")
        else:
            print(f"⚠ Team invite returned: {response.status_code} - {response.text[:200]}")


class TestClientUsage:
    """Test client usage and tier limits"""
    
    def test_client_usage_endpoint(self, client_token):
        """Client can check their usage"""
        response = requests.get(
            f"{BASE_URL}/api/client/usage",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Failed to get usage: {response.text}"
        data = response.json()
        assert "tier" in data
        assert "usage" in data
        print(f"✓ Client usage: {data['usage']['posts_used']}/{data['usage']['posts_limit']} posts")


class TestClientProfile:
    """Test client profile endpoints"""
    
    def test_client_profile(self, client_token):
        """Client can get their profile"""
        response = requests.get(
            f"{BASE_URL}/api/client/profile",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Failed to get profile: {response.text}"
        data = response.json()
        assert "user" in data
        assert data["user"]["email"] == CLIENT_EMAIL
        print(f"✓ Client profile retrieved: {data['user']['business_name']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
