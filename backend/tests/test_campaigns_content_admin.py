# Test file for Admin Campaigns and Content sections
# Tests campaign CRUD, name editing, status changes, and content enrichment/preview

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com')

@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "admin@swave.com",
        "password": "demoadmin"
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json().get("access_token")

@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Headers with admin auth token"""
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

@pytest.fixture(scope="module")
def test_client_id(admin_headers):
    """Get or create a test client for campaign/content testing"""
    # First try to find existing test client
    response = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
    if response.status_code == 200:
        clients = response.json().get("clients", [])
        for client in clients:
            if client.get("email") == "test.client.ui@example.com":
                return client["id"]
    # If not found, return None - tests will skip
    return None


class TestCampaignsAPI:
    """Test campaigns API endpoints"""
    
    def test_list_campaigns(self, admin_headers):
        """Test listing all campaigns"""
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert "campaigns" in data
        assert "total" in data
        print(f"Found {data['total']} campaigns")
    
    def test_campaigns_have_enriched_fields(self, admin_headers):
        """Test that campaigns include enriched fields like client_name, has_missing_client"""
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        assert response.status_code == 200
        campaigns = response.json().get("campaigns", [])
        
        if campaigns:
            campaign = campaigns[0]
            # Check enriched fields exist
            assert "client_name" in campaign, "Campaign should have client_name field"
            assert "post_count" in campaign, "Campaign should have post_count field"
            assert "has_missing_client" in campaign, "Campaign should have has_missing_client field"
            print(f"Campaign '{campaign['name']}' has client_name='{campaign['client_name']}', has_missing_client={campaign['has_missing_client']}")
    
    def test_create_campaign_requires_client(self, admin_headers, test_client_id):
        """Test creating a campaign requires valid client"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        campaign_data = {
            "client_id": test_client_id,
            "name": f"TEST_Campaign_{uuid.uuid4().hex[:8]}",
            "goal": "Test campaign goal",
            "description": "Test campaign description",
            "start_date": "2026-04-01",
            "end_date": "2026-04-30"
        }
        response = requests.post(f"{BASE_URL}/api/campaigns", json=campaign_data, headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "created"
        assert "campaign" in data
        campaign = data["campaign"]
        assert campaign["name"] == campaign_data["name"]
        print(f"Created campaign: {campaign['id']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/campaigns/{campaign['id']}", headers=admin_headers)
    
    def test_update_campaign_name_persists(self, admin_headers, test_client_id):
        """Test that updating campaign name persists and returns updated campaign"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        # Create a campaign
        campaign_data = {
            "client_id": test_client_id,
            "name": f"TEST_Original_Name_{uuid.uuid4().hex[:8]}",
            "goal": "Test goal"
        }
        create_response = requests.post(f"{BASE_URL}/api/campaigns", json=campaign_data, headers=admin_headers)
        assert create_response.status_code == 200
        campaign_id = create_response.json()["campaign"]["id"]
        
        try:
            # Update the name
            new_name = f"TEST_Updated_Name_{uuid.uuid4().hex[:8]}"
            update_response = requests.patch(
                f"{BASE_URL}/api/campaigns/{campaign_id}",
                json={"name": new_name},
                headers=admin_headers
            )
            assert update_response.status_code == 200
            data = update_response.json()
            assert data.get("status") == "updated"
            assert "campaign" in data, "PATCH should return updated campaign"
            assert data["campaign"]["name"] == new_name, "Updated name should match"
            print(f"Campaign name updated to: {data['campaign']['name']}")
            
            # Verify persistence by fetching again
            get_response = requests.get(f"{BASE_URL}/api/campaigns/{campaign_id}", headers=admin_headers)
            assert get_response.status_code == 200
            fetched_campaign = get_response.json()
            assert fetched_campaign["name"] == new_name, "Name should persist after GET"
        finally:
            # Cleanup
            requests.delete(f"{BASE_URL}/api/campaigns/{campaign_id}", headers=admin_headers)
    
    def test_update_campaign_status(self, admin_headers, test_client_id):
        """Test changing campaign status"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        # Create a campaign
        campaign_data = {
            "client_id": test_client_id,
            "name": f"TEST_Status_Campaign_{uuid.uuid4().hex[:8]}",
            "goal": "Test status changes"
        }
        create_response = requests.post(f"{BASE_URL}/api/campaigns", json=campaign_data, headers=admin_headers)
        assert create_response.status_code == 200
        campaign_id = create_response.json()["campaign"]["id"]
        
        try:
            # Update status to active
            update_response = requests.patch(
                f"{BASE_URL}/api/campaigns/{campaign_id}",
                json={"status": "active"},
                headers=admin_headers
            )
            assert update_response.status_code == 200
            assert update_response.json()["campaign"]["status"] == "active"
            print("Campaign status changed to active")
            
            # Update status to completed
            update_response = requests.patch(
                f"{BASE_URL}/api/campaigns/{campaign_id}",
                json={"status": "completed"},
                headers=admin_headers
            )
            assert update_response.status_code == 200
            assert update_response.json()["campaign"]["status"] == "completed"
            print("Campaign status changed to completed")
        finally:
            # Cleanup
            requests.delete(f"{BASE_URL}/api/campaigns/{campaign_id}", headers=admin_headers)
    
    def test_orphan_campaign_allows_name_edit(self, admin_headers):
        """Test that orphan campaigns (with stale client_id) still allow name edits"""
        # Get campaigns and find one with has_missing_client=True
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        assert response.status_code == 200
        campaigns = response.json().get("campaigns", [])
        
        orphan_campaigns = [c for c in campaigns if c.get("has_missing_client")]
        if not orphan_campaigns:
            pytest.skip("No orphan campaigns to test")
        
        orphan = orphan_campaigns[0]
        original_name = orphan["name"]
        new_name = f"{original_name}_edited"
        
        # Try to update just the name (not the client_id)
        update_response = requests.patch(
            f"{BASE_URL}/api/campaigns/{orphan['id']}",
            json={"name": new_name},
            headers=admin_headers
        )
        assert update_response.status_code == 200, f"Orphan campaign name edit should succeed: {update_response.text}"
        assert update_response.json()["campaign"]["name"] == new_name
        print(f"Orphan campaign name updated from '{original_name}' to '{new_name}'")
        
        # Restore original name
        requests.patch(
            f"{BASE_URL}/api/campaigns/{orphan['id']}",
            json={"name": original_name},
            headers=admin_headers
        )
    
    def test_campaign_analytics(self, admin_headers):
        """Test campaign analytics endpoint"""
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=admin_headers)
        campaigns = response.json().get("campaigns", [])
        
        if not campaigns:
            pytest.skip("No campaigns to test analytics")
        
        campaign_id = campaigns[0]["id"]
        analytics_response = requests.get(
            f"{BASE_URL}/api/campaigns/{campaign_id}/analytics",
            headers=admin_headers
        )
        assert analytics_response.status_code == 200
        data = analytics_response.json()
        assert "posts" in data
        assert "metrics" in data
        print(f"Campaign analytics: {data['posts']['total']} posts, {data['metrics']['reach']} reach")


class TestContentAPI:
    """Test admin content API endpoints"""
    
    def test_list_content(self, admin_headers):
        """Test listing all content posts"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert "posts" in data
        print(f"Found {len(data['posts'])} content posts")
    
    def test_content_has_enriched_fields(self, admin_headers):
        """Test that content posts include enriched fields"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200
        posts = response.json().get("posts", [])
        
        if posts:
            post = posts[0]
            # Check enriched fields
            assert "client_name" in post, "Post should have client_name"
            assert "media_count" in post, "Post should have media_count"
            assert "platforms" in post, "Post should have platforms array"
            assert "platform_count" in post, "Post should have platform_count"
            print(f"Post '{post['title']}' has client_name='{post['client_name']}', media_count={post['media_count']}")
    
    def test_create_content_post(self, admin_headers, test_client_id):
        """Test creating a content post"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        post_data = {
            "client_id": test_client_id,
            "title": f"TEST_Post_{uuid.uuid4().hex[:8]}",
            "content": "Test post content for testing",
            "platform": "instagram",
            "platforms": ["instagram"],
            "status": "draft",
            "content_type": "image"
        }
        response = requests.post(f"{BASE_URL}/api/admin/content", json=post_data, headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert data.get("id"), "Created post should have an ID"
        assert data.get("client_name"), "Created post should have enriched client_name"
        print(f"Created post: {data['id']} with client_name={data['client_name']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{data['id']}", headers=admin_headers)
    
    def test_update_content_post(self, admin_headers, test_client_id):
        """Test updating a content post and verifying it returns updated post"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        # Create a post
        post_data = {
            "client_id": test_client_id,
            "title": f"TEST_Update_Post_{uuid.uuid4().hex[:8]}",
            "content": "Original content",
            "platform": "instagram",
            "status": "draft"
        }
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=post_data, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        try:
            # Update the post
            update_data = {
                "title": "Updated Title",
                "content": "Updated content",
                "status": "pending_review"
            }
            update_response = requests.put(
                f"{BASE_URL}/api/admin/content/{post_id}",
                json=update_data,
                headers=admin_headers
            )
            assert update_response.status_code == 200
            data = update_response.json()
            assert data.get("status") == "updated"
            assert "post" in data, "PUT should return updated post"
            assert data["post"]["title"] == "Updated Title"
            assert data["post"]["status"] == "pending_review"
            print(f"Post updated: title='{data['post']['title']}', status='{data['post']['status']}'")
        finally:
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)
    
    def test_content_status_change(self, admin_headers, test_client_id):
        """Test changing content post status"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        # Create a post
        post_data = {
            "client_id": test_client_id,
            "title": f"TEST_Status_Post_{uuid.uuid4().hex[:8]}",
            "content": "Test content",
            "platform": "instagram",
            "status": "draft"
        }
        create_response = requests.post(f"{BASE_URL}/api/admin/content", json=post_data, headers=admin_headers)
        assert create_response.status_code == 200
        post_id = create_response.json()["id"]
        
        try:
            # Change status through various states
            for new_status in ["pending_review", "approved", "scheduled", "published"]:
                update_response = requests.put(
                    f"{BASE_URL}/api/admin/content/{post_id}",
                    json={"status": new_status},
                    headers=admin_headers
                )
                assert update_response.status_code == 200
                assert update_response.json()["post"]["status"] == new_status
                print(f"Post status changed to: {new_status}")
        finally:
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)
    
    def test_content_media_urls_normalized(self, admin_headers):
        """Test that content posts have media_urls properly handled"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200
        posts = response.json().get("posts", [])
        
        posts_with_media = [p for p in posts if p.get("media_count", 0) > 0]
        if not posts_with_media:
            pytest.skip("No posts with media to test")
        
        post = posts_with_media[0]
        assert isinstance(post.get("media_urls"), list), "media_urls should be a list"
        assert post.get("primary_media_url"), "Post with media should have primary_media_url"
        print(f"Post has {post['media_count']} media items, primary: {post['primary_media_url'][:50]}...")


class TestCampaignSearchFilter:
    """Test campaign search and filter functionality"""
    
    def test_filter_by_status(self, admin_headers):
        """Test filtering campaigns by status"""
        response = requests.get(f"{BASE_URL}/api/campaigns?status=planned", headers=admin_headers)
        assert response.status_code == 200
        campaigns = response.json().get("campaigns", [])
        for campaign in campaigns:
            assert campaign["status"] == "planned", f"Expected planned status, got {campaign['status']}"
        print(f"Found {len(campaigns)} planned campaigns")
    
    def test_filter_by_client(self, admin_headers, test_client_id):
        """Test filtering campaigns by client_id"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        response = requests.get(f"{BASE_URL}/api/campaigns?client_id={test_client_id}", headers=admin_headers)
        assert response.status_code == 200
        campaigns = response.json().get("campaigns", [])
        for campaign in campaigns:
            assert campaign["client_id"] == test_client_id
        print(f"Found {len(campaigns)} campaigns for client {test_client_id}")


class TestContentClientFilter:
    """Test content filtering by client"""
    
    def test_get_client_content(self, admin_headers, test_client_id):
        """Test getting content for specific client"""
        if not test_client_id:
            pytest.skip("No test client available")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/content/client/{test_client_id}",
            headers=admin_headers
        )
        assert response.status_code == 200
        posts = response.json().get("posts", [])
        for post in posts:
            assert post["client_id"] == test_client_id
        print(f"Found {len(posts)} posts for client {test_client_id}")
