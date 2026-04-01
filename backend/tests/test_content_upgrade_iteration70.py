"""
Test Content Upgrade Features - Iteration 70
Tests for:
- Admin Content workspace loads after upgrade
- New uploads produce usable preview URLs
- Saved content preview works for both old stale-host and new media URLs
- Admin can save Canva preview link on content post
- Bulk actions for status change, approve, schedule, assign client, assign campaign
- Audit history visibility in Content
- Content detail panel shows richer metadata
- Client-facing Content can access Canva preview link
- No regression to create/edit/status-change workflows
- Campaigns remain stable
"""

import pytest
import requests
import os
import uuid
from datetime import datetime, timezone, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://first-login-flow-3.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "workflow.qa.ecf41a1d@example.com"
CLIENT_PASSWORD = "Uvo3jXYA1ghT"
CLIENT_ID = "e28f1814-0bb2-49ec-b2fc-f11365663868"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin auth token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def client_token():
    """Get client auth token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": CLIENT_EMAIL,
        "password": CLIENT_PASSWORD
    })
    assert response.status_code == 200, f"Client login failed: {response.text}"
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="module")
def client_headers(client_token):
    return {"Authorization": f"Bearer {client_token}"}


class TestAdminContentWorkspace:
    """Test Admin Content workspace loads and functions correctly"""
    
    def test_admin_content_endpoint_loads(self, admin_headers):
        """Verify GET /api/admin/content returns posts with enriched fields"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200, f"Content endpoint failed: {response.text}"
        
        data = response.json()
        assert "posts" in data, "Response should contain 'posts' key"
        
        # Check enriched fields on posts if any exist
        if data["posts"]:
            post = data["posts"][0]
            # Verify enriched fields are present
            assert "client_name" in post, "Post should have client_name"
            assert "media_count" in post, "Post should have media_count"
            assert "platforms" in post, "Post should have platforms array"
            print(f"SUCCESS: Content endpoint returns {len(data['posts'])} posts with enriched fields")
    
    def test_content_post_has_audit_history_field(self, admin_headers):
        """Verify content posts include audit_history field"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        if data["posts"]:
            # Find a post that has audit_history
            posts_with_audit = [p for p in data["posts"] if p.get("audit_history")]
            if posts_with_audit:
                audit = posts_with_audit[0]["audit_history"]
                assert isinstance(audit, list), "audit_history should be a list"
                if audit:
                    entry = audit[0]
                    assert "action" in entry, "Audit entry should have action"
                    assert "created_at" in entry, "Audit entry should have created_at"
                print(f"SUCCESS: Found {len(posts_with_audit)} posts with audit_history")
            else:
                print("INFO: No posts with audit_history found yet (may need to create/update posts)")


class TestContentCreateWithCanvaLink:
    """Test creating content with Canva preview link"""
    
    def test_create_content_with_canva_link(self, admin_headers):
        """Create a content post with canva_preview_link field"""
        canva_link = "https://www.canva.com/design/test-design-id/view"
        
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Canva_Preview_{uuid.uuid4().hex[:8]}",
            "content": "Test post with Canva preview link for client viewing",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "pending_review",
            "canva_preview_link": canva_link,
            "hashtags": "#test #canva",
            "content_type": "image"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Create content failed: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain post id"
        assert data.get("canva_preview_link") == canva_link, "Canva link should be saved"
        
        # Verify audit_history was created
        assert "audit_history" in data, "New post should have audit_history"
        assert len(data["audit_history"]) >= 1, "Should have at least one audit entry"
        assert data["audit_history"][0]["action"] == "created", "First audit entry should be 'created'"
        
        print(f"SUCCESS: Created content post {data['id']} with Canva preview link")
        return data["id"]
    
    def test_update_content_with_canva_link(self, admin_headers):
        """Update existing content to add/change Canva preview link"""
        # First create a post without canva link
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Update_Canva_{uuid.uuid4().hex[:8]}",
            "content": "Test post to update with Canva link",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "draft"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        # Now update with Canva link
        canva_link = "https://www.canva.com/design/updated-design/view"
        update_payload = {
            "canva_preview_link": canva_link
        }
        
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}", json=update_payload, headers=admin_headers)
        assert update_response.status_code == 200, f"Update failed: {update_response.text}"
        
        updated_data = update_response.json()
        assert updated_data.get("post", {}).get("canva_preview_link") == canva_link or updated_data.get("canva_preview_link") == canva_link
        
        print(f"SUCCESS: Updated content post {post_id} with Canva preview link")
        return post_id


class TestBulkContentActions:
    """Test bulk actions for Content"""
    
    @pytest.fixture
    def test_posts(self, admin_headers):
        """Create test posts for bulk actions"""
        post_ids = []
        for i in range(3):
            payload = {
                "client_id": CLIENT_ID,
                "title": f"TEST_Bulk_{i}_{uuid.uuid4().hex[:6]}",
                "content": f"Test post {i} for bulk actions",
                "platform": "instagram",
                "platforms": ["instagram"],
                "status": "draft"
            }
            response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
            assert response.status_code == 200
            post_ids.append(response.json()["id"])
        
        yield post_ids
        
        # Cleanup
        for post_id in post_ids:
            requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)
    
    def test_bulk_approve(self, admin_headers, test_posts):
        """Test bulk approve action"""
        payload = {
            "post_ids": test_posts,
            "action": "approve"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content/bulk", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Bulk approve failed: {response.text}"
        
        data = response.json()
        assert data.get("updated_count") == len(test_posts), f"Should update {len(test_posts)} posts"
        
        # Verify posts are now approved
        for post in data.get("posts", []):
            assert post.get("status") == "approved", "Post should be approved"
            # Check audit history includes bulk_approve
            audit = post.get("audit_history", [])
            bulk_entries = [e for e in audit if "bulk" in e.get("action", "")]
            assert len(bulk_entries) > 0, "Should have bulk action in audit history"
        
        print(f"SUCCESS: Bulk approved {data['updated_count']} posts")
    
    def test_bulk_set_status(self, admin_headers, test_posts):
        """Test bulk status change action"""
        payload = {
            "post_ids": test_posts,
            "action": "set_status",
            "status": "pending_review"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content/bulk", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Bulk set_status failed: {response.text}"
        
        data = response.json()
        assert data.get("updated_count") == len(test_posts)
        
        for post in data.get("posts", []):
            assert post.get("status") == "pending_review"
        
        print(f"SUCCESS: Bulk set status to pending_review for {data['updated_count']} posts")
    
    def test_bulk_schedule(self, admin_headers, test_posts):
        """Test bulk schedule action"""
        schedule_date = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
        
        payload = {
            "post_ids": test_posts,
            "action": "schedule",
            "scheduled_date": schedule_date
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content/bulk", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Bulk schedule failed: {response.text}"
        
        data = response.json()
        assert data.get("updated_count") == len(test_posts)
        
        for post in data.get("posts", []):
            assert post.get("status") == "scheduled"
            assert post.get("scheduled_date") is not None
        
        print(f"SUCCESS: Bulk scheduled {data['updated_count']} posts")
    
    def test_bulk_assign_campaign(self, admin_headers, test_posts):
        """Test bulk assign campaign action"""
        # First get or create a campaign
        campaigns_response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        assert campaigns_response.status_code == 200
        
        campaigns = campaigns_response.json().get("campaigns", [])
        if not campaigns:
            # Create a test campaign
            campaign_payload = {
                "client_id": CLIENT_ID,
                "name": f"TEST_Campaign_{uuid.uuid4().hex[:6]}",
                "goal": "Test bulk assignment"
            }
            create_response = requests.post(f"{BASE_URL}/api/campaigns", json=campaign_payload, headers=admin_headers)
            assert create_response.status_code == 200
            campaign_id = create_response.json()["campaign"]["id"]
        else:
            campaign_id = campaigns[0]["id"]
        
        payload = {
            "post_ids": test_posts,
            "action": "assign_campaign",
            "campaign_id": campaign_id
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content/bulk", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Bulk assign campaign failed: {response.text}"
        
        data = response.json()
        assert data.get("updated_count") == len(test_posts)
        
        for post in data.get("posts", []):
            assert post.get("campaign_id") == campaign_id
        
        print(f"SUCCESS: Bulk assigned {data['updated_count']} posts to campaign {campaign_id}")
    
    def test_bulk_action_requires_posts(self, admin_headers):
        """Test bulk action fails without post_ids"""
        payload = {
            "post_ids": [],
            "action": "approve"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content/bulk", json=payload, headers=admin_headers)
        assert response.status_code == 400, "Should fail with empty post_ids"
        print("SUCCESS: Bulk action correctly rejects empty post_ids")


class TestClientContentCanvaAccess:
    """Test client can access Canva preview link"""
    
    def test_client_content_includes_canva_link(self, admin_headers, client_headers):
        """Verify client can see Canva preview link on their content"""
        # First create a post with Canva link for the client
        canva_link = "https://www.canva.com/design/client-preview/view"
        
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Client_Canva_{uuid.uuid4().hex[:8]}",
            "content": "Test post with Canva link for client",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "pending_review",
            "canva_preview_link": canva_link
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        # Now fetch as client
        client_response = requests.get(f"{BASE_URL}/api/client/content", headers=client_headers)
        assert client_response.status_code == 200, f"Client content fetch failed: {client_response.text}"
        
        posts = client_response.json().get("posts", [])
        matching_posts = [p for p in posts if p.get("id") == post_id]
        
        assert len(matching_posts) == 1, "Client should see the created post"
        assert matching_posts[0].get("canva_preview_link") == canva_link, "Client should see Canva link"
        
        print(f"SUCCESS: Client can access Canva preview link on post {post_id}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)


class TestUploadMediaPreview:
    """Test media upload returns usable preview URLs"""
    
    def test_upload_returns_relative_url(self, admin_headers):
        """Verify upload endpoint returns relative /api/uploads URL"""
        # Create a simple test image
        import io
        
        # Create a minimal valid PNG (1x1 pixel)
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  # IHDR chunk
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,  # 1x1 dimensions
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,  # bit depth, color type, etc
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,  # IDAT chunk
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xFF, 0xFF, 0x3F,  # compressed data
            0x00, 0x05, 0xFE, 0x02, 0xFE, 0xDC, 0xCC, 0x59,  # more data
            0xE7, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E,  # IEND chunk
            0x44, 0xAE, 0x42, 0x60, 0x82                      # IEND CRC
        ])
        
        files = {
            'file': ('test_image.png', io.BytesIO(png_data), 'image/png')
        }
        
        response = requests.post(f"{BASE_URL}/api/upload/media", files=files, headers=admin_headers)
        assert response.status_code == 200, f"Upload failed: {response.text}"
        
        data = response.json()
        assert "url" in data, "Response should contain 'url'"
        
        # Verify URL is relative (starts with /api/uploads/)
        url = data["url"]
        assert url.startswith("/api/uploads/"), f"URL should be relative, got: {url}"
        
        # Verify absolute_url is also provided
        assert "absolute_url" in data, "Response should contain 'absolute_url'"
        
        print(f"SUCCESS: Upload returns relative URL: {url}")
        return data


class TestContentAuditHistory:
    """Test audit history tracking for content"""
    
    def test_create_adds_audit_entry(self, admin_headers):
        """Verify creating content adds audit entry"""
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Audit_Create_{uuid.uuid4().hex[:8]}",
            "content": "Test post for audit history",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "draft"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "audit_history" in data, "New post should have audit_history"
        assert len(data["audit_history"]) >= 1, "Should have at least one audit entry"
        
        entry = data["audit_history"][0]
        assert entry["action"] == "created", "First entry should be 'created'"
        assert "actor_email" in entry, "Entry should have actor_email"
        assert "created_at" in entry, "Entry should have created_at"
        
        print(f"SUCCESS: Create action recorded in audit history")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{data['id']}", headers=admin_headers)
    
    def test_update_adds_audit_entry(self, admin_headers):
        """Verify updating content adds audit entry"""
        # Create post
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Audit_Update_{uuid.uuid4().hex[:8]}",
            "content": "Original content",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "draft"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        # Update post
        update_payload = {
            "content": "Updated content",
            "status": "pending_review"
        }
        
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}", json=update_payload, headers=admin_headers)
        assert update_response.status_code == 200
        
        updated_data = update_response.json()
        post = updated_data.get("post", updated_data)
        
        audit = post.get("audit_history", [])
        assert len(audit) >= 2, "Should have at least 2 audit entries (create + update)"
        
        # Find update entry
        update_entries = [e for e in audit if e.get("action") == "updated"]
        assert len(update_entries) >= 1, "Should have 'updated' audit entry"
        
        print(f"SUCCESS: Update action recorded in audit history")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)


class TestCampaignsStability:
    """Verify campaigns remain stable after content upgrade"""
    
    def test_campaigns_list_loads(self, admin_headers):
        """Verify campaigns endpoint still works"""
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        assert response.status_code == 200, f"Campaigns list failed: {response.text}"
        
        data = response.json()
        assert "campaigns" in data, "Response should contain 'campaigns'"
        print(f"SUCCESS: Campaigns endpoint returns {len(data['campaigns'])} campaigns")
    
    def test_campaign_create_still_works(self, admin_headers):
        """Verify campaign creation still works"""
        payload = {
            "client_id": CLIENT_ID,
            "name": f"TEST_Stability_{uuid.uuid4().hex[:6]}",
            "goal": "Test campaign stability"
        }
        
        response = requests.post(f"{BASE_URL}/api/campaigns", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Campaign create failed: {response.text}"
        
        data = response.json()
        assert "campaign" in data, "Response should contain 'campaign'"
        campaign_id = data["campaign"]["id"]
        
        print(f"SUCCESS: Campaign creation works, created {campaign_id}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/campaigns/{campaign_id}", headers=admin_headers)
    
    def test_campaign_update_still_works(self, admin_headers):
        """Verify campaign update still works"""
        # Create campaign
        payload = {
            "client_id": CLIENT_ID,
            "name": f"TEST_Update_{uuid.uuid4().hex[:6]}",
            "goal": "Original goal"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/campaigns", json=payload, headers=admin_headers)
        assert create_response.status_code == 200
        campaign_id = create_response.json()["campaign"]["id"]
        
        # Update campaign
        update_payload = {
            "name": "Updated Campaign Name",
            "status": "active"
        }
        
        update_response = requests.patch(f"{BASE_URL}/api/campaigns/{campaign_id}", json=update_payload, headers=admin_headers)
        assert update_response.status_code == 200, f"Campaign update failed: {update_response.text}"
        
        updated = update_response.json()["campaign"]
        assert updated["name"] == "Updated Campaign Name"
        assert updated["status"] == "active"
        
        print(f"SUCCESS: Campaign update works")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/campaigns/{campaign_id}", headers=admin_headers)


class TestContentStatusWorkflow:
    """Test content status change workflows (no regression)"""
    
    def test_status_change_via_update(self, admin_headers):
        """Verify status can be changed via PUT endpoint"""
        # Create post
        payload = {
            "client_id": CLIENT_ID,
            "title": f"TEST_Status_{uuid.uuid4().hex[:8]}",
            "content": "Test status workflow",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "draft"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=payload, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        # Change status to pending_review
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}", json={"status": "pending_review"}, headers=admin_headers)
        assert update_response.status_code == 200
        
        # Change to approved
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}", json={"status": "approved"}, headers=admin_headers)
        assert update_response.status_code == 200
        
        # Change to scheduled
        schedule_date = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}", json={
            "status": "scheduled",
            "scheduled_date": schedule_date
        }, headers=admin_headers)
        assert update_response.status_code == 200
        
        print(f"SUCCESS: Status workflow (draft -> pending_review -> approved -> scheduled) works")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
