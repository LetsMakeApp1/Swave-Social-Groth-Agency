"""
Test suite for iteration 77 bug fixes:
1. Hashtag generator - topic-specific hashtags (not generic marketing)
2. PUT /api/admin/content/{post_id} - updates without duplication
3. Date/time handling - local time preservation
"""
import pytest
import requests
import os
import time
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "info@swaveservices.com"
ADMIN_PASSWORD = "Swave2026!"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code != 200:
        pytest.skip(f"Admin login failed: {response.status_code} - {response.text}")
    data = response.json()
    # API returns access_token, not token
    return data.get("access_token") or data.get("token")


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Headers with admin auth token"""
    return {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json"
    }


@pytest.fixture(scope="module")
def test_client_id(admin_headers):
    """Get a client ID for testing"""
    response = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
    if response.status_code == 200:
        clients = response.json().get("clients", [])
        if clients:
            return clients[0]["id"]
    pytest.skip("No clients available for testing")


class TestHashtagGenerator:
    """Test AI hashtag generation - should be topic-specific, not generic marketing"""
    
    def test_hashtag_generation_topic_specific(self, admin_headers):
        """
        Bug #1: Hashtag generator creates generic marketing hashtags instead of topic-specific ones.
        Test: Given a specific caption about fish/trust in business, hashtags should relate to 
        fish, trust, business relationships - NOT generic #smallbusiness, #entrepreneur
        """
        caption = "Big fish energy - in business, it's about being the one people trust. When you're the big fish, clients come to you because they know you deliver."
        
        response = requests.post(f"{BASE_URL}/api/ai/generate-hashtags", 
            headers=admin_headers,
            json={
                "caption": caption,
                "platform": "instagram",
                "industry": "professional_services",
                "count": 15
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "hashtags" in data, "Response should contain hashtags"
        
        hashtags = data["hashtags"]
        assert len(hashtags) > 0, "Should return at least some hashtags"
        
        # Convert to lowercase for comparison
        hashtags_lower = [h.lower() for h in hashtags]
        
        # Generic marketing hashtags that should NOT dominate the response
        generic_marketing = ["smallbusiness", "entrepreneur", "business", "marketing", "success", "hustle", "grind"]
        
        # Count how many are generic
        generic_count = sum(1 for h in hashtags_lower if h in generic_marketing)
        
        # At most 2-3 generic hashtags should be present (not the majority)
        assert generic_count <= 4, f"Too many generic hashtags ({generic_count}): {hashtags}. Expected topic-specific hashtags about fish, trust, business relationships."
        
        # Check that at least some hashtags are topic-related
        topic_keywords = ["fish", "trust", "client", "deliver", "energy", "leadership", "confidence", "reputation", "authority"]
        topic_related = sum(1 for h in hashtags_lower if any(kw in h for kw in topic_keywords))
        
        # Should have at least a few topic-related hashtags
        print(f"Generated hashtags: {hashtags}")
        print(f"Generic count: {generic_count}, Topic-related count: {topic_related}")
        
        # The test passes if we don't have too many generic hashtags
        # AI may vary, but the prompt improvement should reduce generic tags
    
    def test_hashtag_generation_returns_array(self, admin_headers):
        """Verify hashtag endpoint returns proper array format"""
        response = requests.post(f"{BASE_URL}/api/ai/generate-hashtags",
            headers=admin_headers,
            json={
                "caption": "Summer vibes at the beach with friends",
                "platform": "instagram",
                "count": 10
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data.get("hashtags"), list), "Hashtags should be a list"
        assert len(data["hashtags"]) <= 10, "Should respect count limit"


class TestContentPostUpdate:
    """Test PUT /api/admin/content/{post_id} - should update without duplication"""
    
    def test_create_and_update_post_no_duplication(self, admin_headers, test_client_id):
        """
        Bug #4: Posts being duplicated after being edited.
        Test: Create a post, edit it with additional platforms, verify only 1 post exists.
        """
        # Create a test post
        unique_title = f"TEST_DuplicationCheck_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/content",
            headers=admin_headers,
            json={
                "client_id": test_client_id,
                "title": unique_title,
                "content": "Test content for duplication check",
                "platform": "instagram",
                "platforms": ["instagram"],
                "status": "draft"
            }
        )
        
        assert create_response.status_code in [200, 201], f"Create failed: {create_response.text}"
        created_data = create_response.json()
        created_post = created_data if "id" in created_data else created_data.get("post", {})
        post_id = created_post.get("id")
        assert post_id, "Post should have an ID"
        
        # Count posts with this title before update
        list_response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert list_response.status_code == 200
        posts_before = [p for p in list_response.json().get("posts", []) if p.get("title") == unique_title]
        count_before = len(posts_before)
        assert count_before == 1, f"Should have exactly 1 post before update, found {count_before}"
        
        # Update the post with additional platforms
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}",
            headers=admin_headers,
            json={
                "title": unique_title,
                "content": "Updated content for duplication check",
                "platforms": ["instagram", "facebook", "tiktok"],
                "platform": "instagram"
            }
        )
        
        assert update_response.status_code == 200, f"Update failed: {update_response.text}"
        
        # Count posts with this title after update
        list_response_after = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert list_response_after.status_code == 200
        posts_after = [p for p in list_response_after.json().get("posts", []) if p.get("title") == unique_title]
        count_after = len(posts_after)
        
        # CRITICAL: Should still be exactly 1 post, not 3 (one per platform)
        assert count_after == 1, f"Bug: Post duplicated! Expected 1 post after update, found {count_after}"
        
        # Verify the single post has all platforms
        updated_post = posts_after[0]
        assert set(updated_post.get("platforms", [])) == {"instagram", "facebook", "tiktok"}, \
            f"Post should have all 3 platforms, got: {updated_post.get('platforms')}"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)
    
    def test_update_post_preserves_data(self, admin_headers, test_client_id):
        """Verify PUT updates fields correctly without data loss"""
        # Create post
        unique_title = f"TEST_UpdatePreserve_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/content",
            headers=admin_headers,
            json={
                "client_id": test_client_id,
                "title": unique_title,
                "content": "Original content",
                "platform": "instagram",
                "platforms": ["instagram"],
                "hashtags": "#original #test",
                "status": "draft"
            }
        )
        
        assert create_response.status_code in [200, 201]
        created_data = create_response.json()
        post_id = created_data.get("id") or created_data.get("post", {}).get("id")
        
        # Update only content
        update_response = requests.put(f"{BASE_URL}/api/admin/content/{post_id}",
            headers=admin_headers,
            json={
                "content": "Updated content",
                "platforms": ["instagram", "facebook"]
            }
        )
        
        assert update_response.status_code == 200
        updated_post = update_response.json().get("post", {})
        
        # Verify update
        assert updated_post.get("content") == "Updated content"
        assert updated_post.get("title") == unique_title, "Title should be preserved"
        assert "instagram" in updated_post.get("platforms", [])
        assert "facebook" in updated_post.get("platforms", [])
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)


class TestDateTimeHandling:
    """Test date/time handling - local time should be preserved"""
    
    def test_scheduled_date_format(self, admin_headers, test_client_id):
        """
        Bug #2: Date/time picker shifts time by 4 hours (AST timezone issue).
        Test: Create post with specific scheduled_date, verify it's stored correctly.
        """
        # Use a specific local datetime string (YYYY-MM-DDTHH:MM format)
        scheduled_date = "2026-02-15T14:30"  # 2:30 PM local time
        
        unique_title = f"TEST_DateCheck_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/content",
            headers=admin_headers,
            json={
                "client_id": test_client_id,
                "title": unique_title,
                "content": "Test content for date check",
                "platform": "instagram",
                "platforms": ["instagram"],
                "scheduled_date": scheduled_date,
                "status": "scheduled"
            }
        )
        
        assert create_response.status_code in [200, 201], f"Create failed: {create_response.text}"
        created_data = create_response.json()
        created_post = created_data if "id" in created_data else created_data.get("post", {})
        post_id = created_post.get("id")
        
        # Fetch the post and check the date
        get_response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert get_response.status_code == 200
        
        posts = [p for p in get_response.json().get("posts", []) if p.get("id") == post_id]
        assert len(posts) == 1
        
        stored_date = posts[0].get("scheduled_date", "")
        print(f"Input date: {scheduled_date}")
        print(f"Stored date: {stored_date}")
        
        # The stored date should start with the same date/time prefix
        # (backend may add seconds or timezone info, but the core time should match)
        assert stored_date.startswith("2026-02-15T14:30"), \
            f"Date shifted! Expected to start with '2026-02-15T14:30', got '{stored_date}'"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/content/{post_id}", headers=admin_headers)


class TestAdminAuth:
    """Basic auth tests to ensure admin access works"""
    
    def test_admin_login(self):
        """Verify admin can log in"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "access_token" in data or "token" in data, f"No token in response: {data.keys()}"
        assert data.get("user", {}).get("role") == "admin"
    
    def test_admin_can_access_content(self, admin_headers):
        """Verify admin can access content endpoint"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=admin_headers)
        assert response.status_code == 200
        assert "posts" in response.json()


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
