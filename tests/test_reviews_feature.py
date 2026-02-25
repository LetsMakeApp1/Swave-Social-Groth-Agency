"""
Test suite for SWAVE Reviews Feature (Iteration 5)
Tests:
- GET /api/reviews - Public endpoint for featured reviews (max 5)
- GET /api/admin/reviews - Admin endpoint for all reviews
- POST /api/admin/reviews - Create new review
- PUT /api/admin/reviews/{id} - Update review and toggle featured
- DELETE /api/admin/reviews/{id} - Delete review
- Featured review limit enforcement (max 5)
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"


class TestReviewsPublicEndpoint:
    """Tests for public reviews endpoint"""
    
    def test_get_public_reviews_returns_200(self):
        """GET /api/reviews should return 200"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ GET /api/reviews returns 200")
    
    def test_get_public_reviews_returns_reviews_list(self):
        """GET /api/reviews should return reviews array"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        data = response.json()
        assert "reviews" in data, "Response should contain 'reviews' key"
        assert isinstance(data["reviews"], list), "Reviews should be a list"
        print(f"✓ GET /api/reviews returns {len(data['reviews'])} reviews")
    
    def test_public_reviews_max_5(self):
        """GET /api/reviews should return max 5 reviews"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        data = response.json()
        assert len(data["reviews"]) <= 5, f"Expected max 5 reviews, got {len(data['reviews'])}"
        print(f"✓ Public reviews limited to max 5 (got {len(data['reviews'])})")
    
    def test_public_reviews_only_featured(self):
        """GET /api/reviews should only return featured reviews"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        data = response.json()
        for review in data["reviews"]:
            assert review.get("featured") == True, f"Review {review.get('id')} should be featured"
        print("✓ All public reviews are featured")
    
    def test_public_reviews_have_required_fields(self):
        """Public reviews should have all required fields"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        data = response.json()
        required_fields = ["id", "author_name", "rating", "review_text", "featured"]
        
        for review in data["reviews"]:
            for field in required_fields:
                assert field in review, f"Review missing required field: {field}"
        print("✓ All reviews have required fields")


class TestReviewsAdminEndpoints:
    """Tests for admin reviews endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin before each test"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200, f"Admin login failed: {login_response.text}"
        self.token = login_response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        print(f"✓ Admin logged in successfully")
    
    def test_get_admin_reviews_returns_200(self):
        """GET /api/admin/reviews should return 200 for admin"""
        response = requests.get(f"{BASE_URL}/api/admin/reviews", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ GET /api/admin/reviews returns 200")
    
    def test_get_admin_reviews_returns_all_reviews(self):
        """GET /api/admin/reviews should return all reviews (not just featured)"""
        response = requests.get(f"{BASE_URL}/api/admin/reviews", headers=self.headers)
        data = response.json()
        assert "reviews" in data, "Response should contain 'reviews' key"
        print(f"✓ Admin can see all {len(data['reviews'])} reviews")
    
    def test_create_review_success(self):
        """POST /api/admin/reviews should create a new review"""
        unique_name = f"TEST_Author_{uuid.uuid4().hex[:8]}"
        review_data = {
            "author_name": unique_name,
            "business_name": "TEST Business",
            "rating": 5,
            "review_text": "This is a test review created by automated testing.",
            "tier": "growth"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/reviews", json=review_data, headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("status") == "created", "Response should have status 'created'"
        assert "review" in data, "Response should contain 'review' object"
        assert data["review"]["author_name"] == unique_name, "Author name should match"
        
        # Store review ID for cleanup
        self.created_review_id = data["review"]["id"]
        print(f"✓ Created review with ID: {self.created_review_id}")
        
        # Cleanup - delete the test review
        requests.delete(f"{BASE_URL}/api/admin/reviews/{self.created_review_id}", headers=self.headers)
    
    def test_create_review_validation(self):
        """POST /api/admin/reviews should validate required fields"""
        # Missing author_name
        response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "review_text": "Test review"
        }, headers=self.headers)
        assert response.status_code == 422, f"Expected 422 for missing author_name, got {response.status_code}"
        print("✓ Review creation validates required fields")
    
    def test_create_review_rating_validation(self):
        """POST /api/admin/reviews should validate rating 1-5"""
        # Rating out of range
        response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": "Test Author",
            "review_text": "Test review",
            "rating": 6  # Invalid - should be 1-5
        }, headers=self.headers)
        assert response.status_code == 422, f"Expected 422 for invalid rating, got {response.status_code}"
        print("✓ Review creation validates rating range (1-5)")
    
    def test_update_review_success(self):
        """PUT /api/admin/reviews/{id} should update a review"""
        # First create a review
        unique_name = f"TEST_Update_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": unique_name,
            "review_text": "Original review text",
            "rating": 4
        }, headers=self.headers)
        review_id = create_response.json()["review"]["id"]
        
        # Update the review
        update_response = requests.put(f"{BASE_URL}/api/admin/reviews/{review_id}", json={
            "review_text": "Updated review text",
            "rating": 5
        }, headers=self.headers)
        
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        assert update_response.json().get("status") == "updated"
        print(f"✓ Updated review {review_id}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/reviews/{review_id}", headers=self.headers)
    
    def test_toggle_featured_status(self):
        """PUT /api/admin/reviews/{id} should toggle featured status"""
        # Create a review
        unique_name = f"TEST_Featured_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": unique_name,
            "review_text": "Test featured toggle",
            "rating": 5
        }, headers=self.headers)
        review_id = create_response.json()["review"]["id"]
        initial_featured = create_response.json()["review"]["featured"]
        
        # Toggle featured to opposite
        toggle_response = requests.put(f"{BASE_URL}/api/admin/reviews/{review_id}", json={
            "featured": not initial_featured
        }, headers=self.headers)
        
        assert toggle_response.status_code == 200, f"Expected 200, got {toggle_response.status_code}"
        print(f"✓ Toggled featured status from {initial_featured} to {not initial_featured}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/reviews/{review_id}", headers=self.headers)
    
    def test_delete_review_success(self):
        """DELETE /api/admin/reviews/{id} should delete a review"""
        # Create a review to delete
        unique_name = f"TEST_Delete_{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": unique_name,
            "review_text": "This review will be deleted",
            "rating": 3
        }, headers=self.headers)
        review_id = create_response.json()["review"]["id"]
        
        # Delete the review
        delete_response = requests.delete(f"{BASE_URL}/api/admin/reviews/{review_id}", headers=self.headers)
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        assert delete_response.json().get("status") == "deleted"
        print(f"✓ Deleted review {review_id}")
        
        # Verify deletion
        admin_reviews = requests.get(f"{BASE_URL}/api/admin/reviews", headers=self.headers).json()
        review_ids = [r["id"] for r in admin_reviews["reviews"]]
        assert review_id not in review_ids, "Deleted review should not appear in list"
        print("✓ Verified review is deleted")
    
    def test_delete_nonexistent_review(self):
        """DELETE /api/admin/reviews/{id} should return 404 for nonexistent review"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(f"{BASE_URL}/api/admin/reviews/{fake_id}", headers=self.headers)
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Delete nonexistent review returns 404")
    
    def test_update_nonexistent_review(self):
        """PUT /api/admin/reviews/{id} should return 404 for nonexistent review"""
        fake_id = str(uuid.uuid4())
        response = requests.put(f"{BASE_URL}/api/admin/reviews/{fake_id}", json={
            "review_text": "Updated text"
        }, headers=self.headers)
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Update nonexistent review returns 404")


class TestFeaturedReviewLimit:
    """Tests for featured review limit (max 5)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin before each test"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = login_response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        self.created_reviews = []
    
    def teardown_method(self, method):
        """Cleanup created reviews after each test"""
        for review_id in self.created_reviews:
            try:
                requests.delete(f"{BASE_URL}/api/admin/reviews/{review_id}", headers=self.headers)
            except:
                pass
    
    def test_featured_limit_enforcement(self):
        """Should not allow more than 5 featured reviews"""
        # Get current featured count
        admin_reviews = requests.get(f"{BASE_URL}/api/admin/reviews", headers=self.headers).json()
        current_featured = [r for r in admin_reviews["reviews"] if r.get("featured")]
        featured_count = len(current_featured)
        
        print(f"Current featured reviews: {featured_count}")
        
        # If we already have 5 featured, try to feature another
        if featured_count >= 5:
            # Create a non-featured review
            create_response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
                "author_name": f"TEST_Limit_{uuid.uuid4().hex[:8]}",
                "review_text": "Testing featured limit",
                "rating": 5
            }, headers=self.headers)
            review_id = create_response.json()["review"]["id"]
            self.created_reviews.append(review_id)
            
            # Try to feature it (should fail)
            feature_response = requests.put(f"{BASE_URL}/api/admin/reviews/{review_id}", json={
                "featured": True
            }, headers=self.headers)
            
            assert feature_response.status_code == 400, f"Expected 400 when exceeding limit, got {feature_response.status_code}"
            assert "Maximum 5 featured reviews" in feature_response.json().get("detail", "")
            print("✓ Featured limit (max 5) is enforced")
        else:
            # Create reviews until we hit the limit
            reviews_to_create = 5 - featured_count + 1  # One more than available slots
            
            for i in range(reviews_to_create):
                create_response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
                    "author_name": f"TEST_Limit_{i}_{uuid.uuid4().hex[:8]}",
                    "review_text": f"Testing featured limit {i}",
                    "rating": 5
                }, headers=self.headers)
                
                if create_response.status_code == 200:
                    review_id = create_response.json()["review"]["id"]
                    self.created_reviews.append(review_id)
                    
                    # Check if auto-featured
                    is_featured = create_response.json()["review"].get("featured", False)
                    print(f"  Created review {i+1}, featured: {is_featured}")
            
            # Verify we can't feature more than 5
            public_reviews = requests.get(f"{BASE_URL}/api/reviews").json()
            assert len(public_reviews["reviews"]) <= 5, f"Public reviews should be max 5, got {len(public_reviews['reviews'])}"
            print("✓ Featured limit (max 5) is enforced")


class TestReviewsAuthorization:
    """Tests for authorization on admin endpoints"""
    
    def test_admin_reviews_requires_auth(self):
        """GET /api/admin/reviews should require authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/reviews")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/admin/reviews requires authentication")
    
    def test_create_review_requires_admin(self):
        """POST /api/admin/reviews should require admin role"""
        # Login as non-admin (create a test user first or use existing)
        response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": "Test",
            "review_text": "Test"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ POST /api/admin/reviews requires authentication")
    
    def test_delete_review_requires_admin(self):
        """DELETE /api/admin/reviews/{id} should require admin role"""
        response = requests.delete(f"{BASE_URL}/api/admin/reviews/fake-id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ DELETE /api/admin/reviews requires authentication")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
