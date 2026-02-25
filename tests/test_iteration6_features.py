"""
Test Suite for SWAVE Iteration 6 Features:
1. Media Upload - Returns full URL for uploaded files
2. Multi-platform selection for content creation
3. Invoice editing (PUT /api/admin/invoices/{id})
4. Get single invoice (GET /api/admin/invoices/{id})
5. Quiz page - 17 questions with service interest and budget questions
6. Quiz budget question - EC$ price ranges
7. Quiz service interest question - 6 service types
8. Results page - Edit/Retake buttons
9. /quiz/edit route - QuizEditPage component
10. Sidebar content badge - 'X sched' format
"""

import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

class TestMediaUpload:
    """Test media upload returns full URL"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    def test_media_upload_returns_full_url(self, admin_token):
        """POST /api/upload/media should return proper full URL for uploaded files"""
        # Create a simple test image (1x1 pixel PNG)
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  # IHDR chunk
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,  # 1x1 dimensions
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,  # bit depth, color type
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,  # IDAT chunk
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xFF, 0xFF, 0x3F,  # compressed data
            0x00, 0x05, 0xFE, 0x02, 0xFE, 0xDC, 0xCC, 0x59,  # more data
            0xE7, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E,  # IEND chunk
            0x44, 0xAE, 0x42, 0x60, 0x82                      # IEND CRC
        ])
        
        files = {
            'file': ('test_image.png', io.BytesIO(png_data), 'image/png')
        }
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/upload/media",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 200, f"Upload failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "url" in data, "Response should contain 'url' field"
        assert "id" in data, "Response should contain 'id' field"
        assert "filename" in data, "Response should contain 'filename' field"
        
        # Verify URL is a full URL (not relative)
        url = data["url"]
        assert url.startswith("http://") or url.startswith("https://"), f"URL should be full URL, got: {url}"
        assert "/uploads/" in url, f"URL should contain '/uploads/', got: {url}"
        
        print(f"✓ Media upload returns full URL: {url}")


class TestInvoiceEndpoints:
    """Test invoice CRUD operations"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    @pytest.fixture
    def test_client_id(self, admin_token):
        """Get or create a test client"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers=headers)
        if response.status_code == 200:
            clients = response.json().get("clients", [])
            if clients:
                return clients[0]["id"]
        pytest.skip("No clients available for testing")
    
    @pytest.fixture
    def test_invoice(self, admin_token, test_client_id):
        """Create a test invoice for testing"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_data = {
            "client_id": test_client_id,
            "amount": 500.00,
            "description": "TEST_Invoice for testing",
            "type": "monthly",
            "due_date": "2025-01-15T00:00:00Z"
        }
        response = requests.post(
            f"{BASE_URL}/api/admin/invoices",
            json=invoice_data,
            headers=headers
        )
        if response.status_code == 200:
            return response.json()
        pytest.skip(f"Failed to create test invoice: {response.text}")
    
    def test_get_single_invoice(self, admin_token, test_invoice):
        """GET /api/admin/invoices/{id} should return single invoice details"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_id = test_invoice["id"]
        
        response = requests.get(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to get invoice: {response.text}"
        data = response.json()
        
        # Verify invoice fields
        assert data["id"] == invoice_id
        assert "amount" in data
        assert "description" in data
        assert "type" in data
        assert "due_date" in data
        assert "client_id" in data
        
        print(f"✓ GET /api/admin/invoices/{invoice_id} returns invoice details")
    
    def test_update_invoice_amount(self, admin_token, test_invoice):
        """PUT /api/admin/invoices/{id} should update invoice amount"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_id = test_invoice["id"]
        
        update_data = {"amount": 750.00}
        response = requests.put(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            json=update_data,
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to update invoice: {response.text}"
        
        # Verify update
        get_response = requests.get(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=headers
        )
        assert get_response.status_code == 200
        updated_invoice = get_response.json()
        assert updated_invoice["amount"] == 750.00, f"Amount not updated: {updated_invoice['amount']}"
        
        print(f"✓ Invoice amount updated to 750.00")
    
    def test_update_invoice_description(self, admin_token, test_invoice):
        """PUT /api/admin/invoices/{id} should update invoice description"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_id = test_invoice["id"]
        
        update_data = {"description": "Updated TEST description"}
        response = requests.put(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            json=update_data,
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to update invoice: {response.text}"
        
        # Verify update
        get_response = requests.get(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=headers
        )
        assert get_response.status_code == 200
        updated_invoice = get_response.json()
        assert "Updated TEST description" in updated_invoice["description"]
        
        print(f"✓ Invoice description updated")
    
    def test_update_invoice_type(self, admin_token, test_invoice):
        """PUT /api/admin/invoices/{id} should update invoice type"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_id = test_invoice["id"]
        
        update_data = {"type": "setup"}
        response = requests.put(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            json=update_data,
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to update invoice: {response.text}"
        
        # Verify update
        get_response = requests.get(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=headers
        )
        assert get_response.status_code == 200
        updated_invoice = get_response.json()
        assert updated_invoice["type"] == "setup"
        
        print(f"✓ Invoice type updated to 'setup'")
    
    def test_update_invoice_due_date(self, admin_token, test_invoice):
        """PUT /api/admin/invoices/{id} should update invoice due_date"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        invoice_id = test_invoice["id"]
        
        new_due_date = "2025-02-28T00:00:00Z"
        update_data = {"due_date": new_due_date}
        response = requests.put(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            json=update_data,
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to update invoice: {response.text}"
        
        # Verify update
        get_response = requests.get(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=headers
        )
        assert get_response.status_code == 200
        updated_invoice = get_response.json()
        assert "2025-02-28" in updated_invoice["due_date"]
        
        print(f"✓ Invoice due_date updated")
    
    def test_update_invoice_not_found(self, admin_token):
        """PUT /api/admin/invoices/{id} should return 404 for nonexistent invoice"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.put(
            f"{BASE_URL}/api/admin/invoices/nonexistent-id-12345",
            json={"amount": 100},
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Returns 404 for nonexistent invoice")
    
    def test_get_invoice_not_found(self, admin_token):
        """GET /api/admin/invoices/{id} should return 404 for nonexistent invoice"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/admin/invoices/nonexistent-id-12345",
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ GET returns 404 for nonexistent invoice")


class TestQuizQuestions:
    """Test quiz questions structure"""
    
    def test_quiz_submit_with_service_interest(self):
        """Quiz should accept service_interest field"""
        quiz_data = {
            "business_type": ["hair_beauty"],
            "years_operating": "1_3_years",
            "contact_channels": ["whatsapp", "instagram"],
            "service_interest": ["graphic_design", "video_content", "social_media"],
            "primary_goal": "social_presence",
            "has_website": "no",
            "brand_quality": "basic",
            "collects_info": "a_little",
            "biggest_challenge": "not_enough_customers",
            "what_helps": ["more_bookings", "better_branding"],
            "relies_on_bookings": "yes_heavily",
            "system_features": ["booking_reminders", "auto_followup"],
            "runs_promotions": "sometimes",
            "has_graphics": "a_few",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works"
        }
        
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        
        assert response.status_code == 200, f"Quiz submit failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "id" in data
        assert "tier" in data
        assert "tier_name" in data
        assert "submission" in data
        
        # Verify service_interest was saved
        assert data["submission"].get("service_interest") == ["graphic_design", "video_content", "social_media"]
        
        print(f"✓ Quiz accepts service_interest field")
        return data["id"]
    
    def test_quiz_submit_with_budget_ranges(self):
        """Quiz should accept monthly_budget field with EC$ ranges"""
        # Test each budget range
        budget_values = [
            "budget_100_500",
            "budget_550_1500",
            "budget_1500_3000",
            "budget_3000_plus"
        ]
        
        for budget in budget_values:
            quiz_data = {
                "business_type": ["professional_services"],
                "years_operating": "3_plus",
                "contact_channels": ["phone"],
                "has_website": "works_well",
                "brand_quality": "strong",
                "collects_info": "organized",
                "biggest_challenge": "want_to_scale",
                "what_helps": ["automation"],
                "relies_on_bookings": "not_really",
                "system_features": [],
                "runs_promotions": "regularly",
                "has_graphics": "professional",
                "growth_seriousness": "real_brand",
                "monthly_budget": budget,
                "investment_mindset": "invest_to_scale"
            }
            
            response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
            assert response.status_code == 200, f"Quiz submit failed for budget {budget}: {response.text}"
            data = response.json()
            assert data["submission"].get("monthly_budget") == budget
            print(f"✓ Quiz accepts budget range: {budget}")
    
    def test_quiz_result_contains_submission(self):
        """Quiz result should contain original submission for editing"""
        quiz_data = {
            "business_type": ["retail_ecommerce"],
            "years_operating": "under_1",
            "contact_channels": ["website"],
            "service_interest": ["website", "app"],
            "primary_goal": "online_presence",
            "has_website": "no",
            "brand_quality": "unprofessional",
            "collects_info": "no",
            "biggest_challenge": "unprofessional_brand",
            "what_helps": ["better_branding"],
            "relies_on_bookings": "not_really",
            "system_features": ["online_payments"],
            "runs_promotions": "no",
            "has_graphics": "no",
            "growth_seriousness": "simple",
            "monthly_budget": "budget_100_500",
            "investment_mindset": "affordable"
        }
        
        # Submit quiz
        submit_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert submit_response.status_code == 200
        result_id = submit_response.json()["id"]
        
        # Get result
        get_response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert get_response.status_code == 200
        result = get_response.json()
        
        # Verify submission is included for editing
        assert "submission" in result, "Result should contain 'submission' for editing"
        assert result["submission"]["business_type"] == ["retail_ecommerce"]
        assert result["submission"]["monthly_budget"] == "budget_100_500"
        
        print(f"✓ Quiz result contains submission for editing")


class TestMultiPlatformContent:
    """Test multi-platform content creation"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    @pytest.fixture
    def test_client_id(self, admin_token):
        """Get a test client"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers=headers)
        if response.status_code == 200:
            clients = response.json().get("clients", [])
            if clients:
                return clients[0]["id"]
        pytest.skip("No clients available for testing")
    
    def test_create_content_with_platform(self, admin_token, test_client_id):
        """Content creation should accept platform field"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Test each platform
        platforms = ["instagram", "facebook", "tiktok", "linkedin", "twitter", "snapchat", "pinterest", "twitch", "threads"]
        
        for platform in platforms:
            content_data = {
                "client_id": test_client_id,
                "title": f"TEST_Post for {platform}",
                "content": f"Test content for {platform} platform",
                "platform": platform,
                "status": "draft"
            }
            
            response = requests.post(
                f"{BASE_URL}/api/admin/content",
                json=content_data,
                headers=headers
            )
            
            assert response.status_code == 200, f"Failed to create content for {platform}: {response.text}"
            data = response.json()
            assert data.get("platform") == platform, f"Platform mismatch: expected {platform}, got {data.get('platform')}"
            print(f"✓ Content created for platform: {platform}")
            
            # Clean up - delete the test post
            if "id" in data:
                requests.delete(f"{BASE_URL}/api/admin/content/{data['id']}", headers=headers)


class TestAdminContentEndpoints:
    """Test admin content endpoints for scheduled posts badge"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    def test_get_content_with_scheduled_status(self, admin_token):
        """GET /api/admin/content should return posts with scheduled status"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=headers)
        
        assert response.status_code == 200, f"Failed to get content: {response.text}"
        data = response.json()
        
        assert "posts" in data, "Response should contain 'posts' field"
        
        # Check that posts have status field
        for post in data["posts"]:
            assert "status" in post, "Each post should have 'status' field"
            assert "platform" in post, "Each post should have 'platform' field"
        
        # Count scheduled posts
        scheduled_count = len([p for p in data["posts"] if p.get("status") == "scheduled"])
        print(f"✓ Found {scheduled_count} scheduled posts")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
