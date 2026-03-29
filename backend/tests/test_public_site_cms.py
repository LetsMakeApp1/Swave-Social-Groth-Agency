"""
Test suite for Public Site CMS - Book a Call and Assessment Funnel pages
Tests: GET public endpoints, admin draft/publish/rollback, and content structure
"""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def admin_token(api_client):
    """Get admin authentication token"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        data = response.json()
        # API returns access_token, not token
        return data.get("access_token") or data.get("token")
    pytest.skip(f"Admin authentication failed: {response.status_code} - {response.text}")


@pytest.fixture(scope="module")
def admin_client(api_client, admin_token):
    """Session with admin auth header"""
    api_client.headers.update({"Authorization": f"Bearer {admin_token}"})
    return api_client


class TestPublicEndpoints:
    """Test public GET endpoints for book-call and start pages"""
    
    def test_get_book_call_public_content(self, api_client):
        """GET /api/public-site/book-call returns structured published content"""
        response = api_client.get(f"{BASE_URL}/api/public-site/book-call")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "page" in data
        assert data["page"] == "book-call"
        assert "content" in data
        
        content = data["content"]
        # Verify book-call structure
        assert "header" in content
        assert "hero" in content
        assert "expectations" in content
        assert "scheduler" in content
        assert "form" in content
        assert "success" in content
        assert "seo" in content
        
        # Verify hero fields
        assert "headline" in content["hero"]
        assert "subheadline" in content["hero"]
        assert "badge_text" in content["hero"]
        assert "background_image" in content["hero"]
        
        # Verify expectations structure
        assert "eyebrow" in content["expectations"]
        assert "items" in content["expectations"]
        assert isinstance(content["expectations"]["items"], list)
        
        print(f"✓ Book-call public content returned with headline: {content['hero']['headline'][:50]}...")
    
    def test_get_start_public_content(self, api_client):
        """GET /api/public-site/start returns structured published content"""
        response = api_client.get(f"{BASE_URL}/api/public-site/start")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "page" in data
        assert data["page"] == "start"
        assert "content" in data
        
        content = data["content"]
        # Verify start page structure
        assert "start_page" in content
        assert "assessment_shell" in content
        assert "assessment_intro" in content
        assert "seo" in content
        
        # Verify start_page fields
        start_page = content["start_page"]
        assert "headline" in start_page
        assert "subheadline" in start_page
        assert "continue_label" in start_page
        assert "lane_options" in start_page
        assert isinstance(start_page["lane_options"], list)
        
        # Verify lane options
        lane_ids = [lane["id"] for lane in start_page["lane_options"]]
        assert "social" in lane_ids
        assert "build" in lane_ids
        assert "operations" in lane_ids
        
        # Verify assessment_intro structure
        assert "lane_sections" in content["assessment_intro"]
        lane_sections = content["assessment_intro"]["lane_sections"]
        assert "social" in lane_sections
        assert "build" in lane_sections
        assert "operations" in lane_sections
        
        print(f"✓ Start page public content returned with headline: {start_page['headline'][:50]}...")
    
    def test_homepage_still_works(self, api_client):
        """Verify no regression - homepage endpoint still works"""
        response = api_client.get(f"{BASE_URL}/api/public-site/homepage")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["page"] == "homepage"
        assert "content" in data
        assert "hero" in data["content"]
        print("✓ Homepage public endpoint still working")
    
    def test_services_still_works(self, api_client):
        """Verify no regression - services endpoint still works"""
        response = api_client.get(f"{BASE_URL}/api/public-site/services")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["page"] == "services"
        assert "content" in data
        assert "list_page" in data["content"]
        print("✓ Services public endpoint still working")


class TestAdminBookCallCMS:
    """Test admin CMS operations for book-call page"""
    
    def test_admin_get_book_call_page(self, admin_client):
        """Admin can load book-call page with draft/published content"""
        response = admin_client.get(f"{BASE_URL}/api/admin/public-site/book-call")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["page"] == "book-call"
        assert "draft" in data
        assert "published" in data
        assert "previous_published" in data
        assert "updated_at" in data
        assert "published_at" in data
        
        # Verify draft structure
        draft = data["draft"]
        assert "hero" in draft
        assert "headline" in draft["hero"]
        
        print("✓ Admin can load book-call page editor")
    
    def test_admin_save_book_call_draft(self, admin_client):
        """Admin can save draft for Book a Call content"""
        # First get current content
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/book-call")
        current = get_response.json()
        
        # Modify draft content
        modified_draft = current["draft"].copy()
        test_headline = f"TEST Draft Headline - {os.urandom(4).hex()}"
        modified_draft["hero"]["headline"] = test_headline
        
        # Save draft
        response = admin_client.put(
            f"{BASE_URL}/api/admin/public-site/book-call/draft",
            json={"content": modified_draft}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["draft"]["hero"]["headline"] == test_headline
        
        # Verify draft was saved by fetching again
        verify_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/book-call")
        verify_data = verify_response.json()
        assert verify_data["draft"]["hero"]["headline"] == test_headline
        
        print(f"✓ Admin saved book-call draft with headline: {test_headline[:30]}...")
    
    def test_admin_publish_book_call(self, admin_client):
        """Admin can publish Book a Call content"""
        # First save a draft with known content
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/book-call")
        current = get_response.json()
        
        modified_draft = current["draft"].copy()
        publish_headline = f"PUBLISHED Headline - {os.urandom(4).hex()}"
        modified_draft["hero"]["headline"] = publish_headline
        
        # Save draft first
        admin_client.put(
            f"{BASE_URL}/api/admin/public-site/book-call/draft",
            json={"content": modified_draft}
        )
        
        # Publish
        response = admin_client.post(f"{BASE_URL}/api/admin/public-site/book-call/publish")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["published"]["hero"]["headline"] == publish_headline
        
        # Verify public endpoint reflects published content
        public_response = admin_client.get(f"{BASE_URL}/api/public-site/book-call")
        public_data = public_response.json()
        assert public_data["content"]["hero"]["headline"] == publish_headline
        
        print(f"✓ Admin published book-call with headline: {publish_headline[:30]}...")
    
    def test_admin_rollback_book_call(self, admin_client):
        """Rollback works for book-call page"""
        # Get current state
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/book-call")
        before_rollback = get_response.json()
        previous_headline = before_rollback["previous_published"]["hero"]["headline"]
        
        # Rollback
        response = admin_client.post(f"{BASE_URL}/api/admin/public-site/book-call/rollback")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # After rollback, published should match previous_published
        assert data["published"]["hero"]["headline"] == previous_headline
        
        print(f"✓ Admin rolled back book-call to previous: {previous_headline[:30]}...")


class TestAdminStartCMS:
    """Test admin CMS operations for start/assessment funnel page"""
    
    def test_admin_get_start_page(self, admin_client):
        """Admin can load start page with draft/published content"""
        response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["page"] == "start"
        assert "draft" in data
        assert "published" in data
        assert "previous_published" in data
        
        # Verify draft structure
        draft = data["draft"]
        assert "start_page" in draft
        assert "assessment_intro" in draft
        assert "assessment_shell" in draft
        
        print("✓ Admin can load start/assessment page editor")
    
    def test_admin_save_start_draft(self, admin_client):
        """Admin can save draft for Assessment Funnel content"""
        # Get current content
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        current = get_response.json()
        
        # Modify draft content
        modified_draft = current["draft"].copy()
        test_headline = f"TEST Start Headline - {os.urandom(4).hex()}"
        modified_draft["start_page"]["headline"] = test_headline
        
        # Save draft
        response = admin_client.put(
            f"{BASE_URL}/api/admin/public-site/start/draft",
            json={"content": modified_draft}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["draft"]["start_page"]["headline"] == test_headline
        
        # Verify draft was saved
        verify_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        verify_data = verify_response.json()
        assert verify_data["draft"]["start_page"]["headline"] == test_headline
        
        print(f"✓ Admin saved start draft with headline: {test_headline[:30]}...")
    
    def test_admin_publish_start(self, admin_client):
        """Admin can publish Assessment Funnel content"""
        # Save a draft with known content
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        current = get_response.json()
        
        modified_draft = current["draft"].copy()
        publish_headline = f"PUBLISHED Start - {os.urandom(4).hex()}"
        modified_draft["start_page"]["headline"] = publish_headline
        
        # Save draft first
        admin_client.put(
            f"{BASE_URL}/api/admin/public-site/start/draft",
            json={"content": modified_draft}
        )
        
        # Publish
        response = admin_client.post(f"{BASE_URL}/api/admin/public-site/start/publish")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["published"]["start_page"]["headline"] == publish_headline
        
        # Verify public endpoint reflects published content
        public_response = admin_client.get(f"{BASE_URL}/api/public-site/start")
        public_data = public_response.json()
        assert public_data["content"]["start_page"]["headline"] == publish_headline
        
        print(f"✓ Admin published start with headline: {publish_headline[:30]}...")
    
    def test_admin_rollback_start(self, admin_client):
        """Rollback works for start/assessment page"""
        # Get current state
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        before_rollback = get_response.json()
        previous_headline = before_rollback["previous_published"]["start_page"]["headline"]
        
        # Rollback
        response = admin_client.post(f"{BASE_URL}/api/admin/public-site/start/rollback")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["published"]["start_page"]["headline"] == previous_headline
        
        print(f"✓ Admin rolled back start to previous: {previous_headline[:30]}...")
    
    def test_assessment_intro_lane_sections(self, admin_client):
        """Verify assessment intro has lane-specific sections"""
        response = admin_client.get(f"{BASE_URL}/api/admin/public-site/start")
        data = response.json()
        
        lane_sections = data["draft"]["assessment_intro"]["lane_sections"]
        
        # Verify social lane
        assert "social" in lane_sections
        social = lane_sections["social"]
        assert "lane_label" in social
        assert "welcome_title" in social
        assert "business_title" in social
        assert "focus_title" in social
        
        # Verify build lane
        assert "build" in lane_sections
        build = lane_sections["build"]
        assert "lane_label" in build
        assert "welcome_title" in build
        
        # Verify operations lane
        assert "operations" in lane_sections
        ops = lane_sections["operations"]
        assert "lane_label" in ops
        assert "welcome_title" in ops
        
        print("✓ Assessment intro has all lane sections (social, build, operations)")


class TestNoRegressionHomepageServices:
    """Verify no regression to existing Homepage and Services CMS tabs"""
    
    def test_admin_homepage_still_works(self, admin_client):
        """Admin can still load and save homepage"""
        response = admin_client.get(f"{BASE_URL}/api/admin/public-site/homepage")
        assert response.status_code == 200
        
        data = response.json()
        assert data["page"] == "homepage"
        assert "hero" in data["draft"]
        assert "headline" in data["draft"]["hero"]
        
        print("✓ Admin homepage CMS still working")
    
    def test_admin_services_still_works(self, admin_client):
        """Admin can still load and save services page"""
        response = admin_client.get(f"{BASE_URL}/api/admin/public-site/services")
        assert response.status_code == 200
        
        data = response.json()
        assert data["page"] == "services"
        assert "list_page" in data["draft"]
        assert "service_overrides" in data["draft"]
        
        print("✓ Admin services CMS still working")
    
    def test_homepage_draft_save(self, admin_client):
        """Homepage draft save still works"""
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/homepage")
        current = get_response.json()
        
        # Just save current draft (no changes)
        response = admin_client.put(
            f"{BASE_URL}/api/admin/public-site/homepage/draft",
            json={"content": current["draft"]}
        )
        assert response.status_code == 200
        print("✓ Homepage draft save still working")
    
    def test_services_draft_save(self, admin_client):
        """Services draft save still works"""
        get_response = admin_client.get(f"{BASE_URL}/api/admin/public-site/services")
        current = get_response.json()
        
        # Just save current draft (no changes)
        response = admin_client.put(
            f"{BASE_URL}/api/admin/public-site/services/draft",
            json={"content": current["draft"]}
        )
        assert response.status_code == 200
        print("✓ Services draft save still working")


class TestContentStructureValidation:
    """Validate content structure matches expected schema"""
    
    def test_book_call_form_fields(self, api_client):
        """Book-call form fields are present"""
        response = api_client.get(f"{BASE_URL}/api/public-site/book-call")
        form = response.json()["content"]["form"]
        
        required_fields = [
            "name_label", "name_placeholder",
            "email_label", "email_placeholder",
            "business_name_label", "business_name_placeholder",
            "phone_label", "phone_placeholder",
            "notes_label", "notes_placeholder"
        ]
        
        for field in required_fields:
            assert field in form, f"Missing form field: {field}"
        
        print("✓ Book-call form has all required fields")
    
    def test_book_call_scheduler_fields(self, api_client):
        """Book-call scheduler fields are present"""
        response = api_client.get(f"{BASE_URL}/api/public-site/book-call")
        scheduler = response.json()["content"]["scheduler"]
        
        required_fields = [
            "calendar_title", "time_title", "details_title",
            "submit_label", "submitting_label"
        ]
        
        for field in required_fields:
            assert field in scheduler, f"Missing scheduler field: {field}"
        
        print("✓ Book-call scheduler has all required fields")
    
    def test_start_page_lane_options(self, api_client):
        """Start page has correct lane options structure"""
        response = api_client.get(f"{BASE_URL}/api/public-site/start")
        lane_options = response.json()["content"]["start_page"]["lane_options"]
        
        assert len(lane_options) >= 3, "Expected at least 3 lane options"
        
        for lane in lane_options:
            assert "id" in lane
            assert "title" in lane
            assert "description" in lane
        
        print("✓ Start page lane options have correct structure")
    
    def test_assessment_navigation_labels(self, api_client):
        """Assessment navigation labels are present"""
        response = api_client.get(f"{BASE_URL}/api/public-site/start")
        nav = response.json()["content"]["assessment_intro"]["navigation"]
        
        required_fields = [
            "start_label", "continue_label",
            "submit_label", "submitting_label"
        ]
        
        for field in required_fields:
            assert field in nav, f"Missing navigation field: {field}"
        
        print("✓ Assessment navigation has all required labels")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
