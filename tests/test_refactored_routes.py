"""
Test file for refactored routes (Batch 1 & 2)
Tests Auth, Quiz, and Reviews routes after moving to separate modules
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"


class TestHealthCheck:
    """Health check endpoint test"""
    
    def test_health_endpoint(self):
        """GET /api/health - Health check"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print("✓ Health check passed")


class TestAuthRoutes:
    """Authentication routes tests - moved to routes/auth.py"""
    
    def test_login_with_admin_credentials(self):
        """POST /api/auth/login - Login with admin credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "access_token" in data, "Missing access_token in response"
        assert "token_type" in data, "Missing token_type in response"
        assert "user" in data, "Missing user in response"
        assert data["token_type"] == "bearer"
        
        # Verify user data
        user = data["user"]
        assert user["email"] == ADMIN_EMAIL
        assert "id" in user
        assert "business_name" in user
        print(f"✓ Admin login successful - User ID: {user['id']}")
        
        return data["access_token"]
    
    def test_login_invalid_credentials(self):
        """POST /api/auth/login - Invalid credentials returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials correctly rejected with 401")
    
    def test_register_new_user(self):
        """POST /api/auth/register - Register new user"""
        unique_email = f"TEST_user_{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "business_name": "TEST Business",
            "phone": "+1234567890",
            "role": "client",
            "tier": "starter"
        })
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == unique_email
        assert data["user"]["business_name"] == "TEST Business"
        assert data["user"]["tier"] == "starter"
        print(f"✓ User registration successful - Email: {unique_email}")
        
        return data["access_token"], data["user"]["id"]
    
    def test_register_duplicate_email(self):
        """POST /api/auth/register - Duplicate email returns 400"""
        # First registration
        unique_email = f"TEST_dup_{uuid.uuid4().hex[:8]}@example.com"
        response1 = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "business_name": "TEST Business 1"
        })
        assert response1.status_code == 200
        
        # Second registration with same email
        response2 = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass456",
            "business_name": "TEST Business 2"
        })
        assert response2.status_code == 400, f"Expected 400 for duplicate email, got {response2.status_code}"
        print("✓ Duplicate email correctly rejected with 400")
    
    def test_get_current_user_with_token(self):
        """GET /api/auth/me - Get current user with auth token"""
        # First login to get token
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get current user
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200, f"Get me failed: {response.text}"
        data = response.json()
        
        # Verify user data
        assert data["email"] == ADMIN_EMAIL
        assert "id" in data
        assert "business_name" in data
        print(f"✓ Get current user successful - Email: {data['email']}")
    
    def test_get_current_user_without_token(self):
        """GET /api/auth/me - Without token returns 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Unauthenticated request correctly rejected")


class TestQuizRoutes:
    """Quiz routes tests - moved to routes/quiz.py"""
    
    def test_submit_quiz(self):
        """POST /api/quiz/submit - Submit quiz and get tier recommendation"""
        quiz_data = {
            "business_type": ["restaurant", "retail"],
            "years_operating": "1-3",
            "service_interest": ["website", "branding"],
            "primary_goal": "more_customers",
            "has_website": "outdated",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "system_features": ["booking_reminders", "auto_followup"],
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": f"TEST_quiz_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Quiz Business",
            "phone": "+1234567890"
        }
        
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert response.status_code == 200, f"Quiz submit failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "id" in data, "Missing id in response"
        assert "tier" in data, "Missing tier in response"
        assert "tier_name" in data, "Missing tier_name in response"
        assert "score" in data, "Missing score in response"
        assert "features" in data, "Missing features in response"
        assert "insights" in data, "Missing insights in response"
        assert "score_breakdown" in data, "Missing score_breakdown in response"
        assert "recommended_addons" in data, "Missing recommended_addons in response"
        
        # Verify tier is valid
        assert data["tier"] in ["starter", "growth", "scale"], f"Invalid tier: {data['tier']}"
        
        # Verify insights structure
        assert len(data["insights"]) > 0, "No insights returned"
        first_insight = data["insights"][0]
        assert "category" in first_insight
        assert "text" in first_insight
        assert "impact" in first_insight
        
        print(f"✓ Quiz submitted - Tier: {data['tier']}, Score: {data['score']}, Result ID: {data['id']}")
        return data["id"]
    
    def test_get_quiz_result_by_id(self):
        """GET /api/quiz/result/{id} - Get quiz result by ID"""
        # First submit a quiz
        quiz_data = {
            "business_type": ["salon"],
            "service_interest": ["website"],
            "has_website": "no",
            "growth_seriousness": "simple",
            "email": f"TEST_result_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Result Business"
        }
        
        submit_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert submit_response.status_code == 200
        result_id = submit_response.json()["id"]
        
        # Get the result
        response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert response.status_code == 200, f"Get quiz result failed: {response.text}"
        data = response.json()
        
        # Verify data matches
        assert data["id"] == result_id
        assert data["business_name"] == "TEST Result Business"
        assert "tier" in data
        assert "insights" in data
        assert "score_breakdown" in data
        print(f"✓ Quiz result retrieved - ID: {result_id}, Tier: {data['tier']}")
    
    def test_get_quiz_result_not_found(self):
        """GET /api/quiz/result/{id} - Non-existent ID returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.get(f"{BASE_URL}/api/quiz/result/{fake_id}")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Non-existent quiz result correctly returns 404")


class TestReviewsRoutes:
    """Reviews routes tests - moved to routes/reviews.py"""
    
    def test_get_public_reviews(self):
        """GET /api/reviews - Get public featured reviews (no auth required)"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        assert response.status_code == 200, f"Get reviews failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "reviews" in data, "Missing reviews in response"
        assert isinstance(data["reviews"], list), "Reviews should be a list"
        
        # If there are reviews, verify structure
        if len(data["reviews"]) > 0:
            review = data["reviews"][0]
            assert "id" in review
            assert "author_name" in review
            assert "rating" in review
            assert "review_text" in review
        
        print(f"✓ Public reviews retrieved - Count: {len(data['reviews'])}")
    
    def test_get_admin_reviews_requires_auth(self):
        """GET /api/admin/reviews - Requires admin auth"""
        response = requests.get(f"{BASE_URL}/api/admin/reviews")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Admin reviews endpoint correctly requires authentication")
    
    def test_get_admin_reviews_with_auth(self):
        """GET /api/admin/reviews - Get all reviews with admin auth"""
        # Login as admin
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get admin reviews
        response = requests.get(
            f"{BASE_URL}/api/admin/reviews",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200, f"Get admin reviews failed: {response.text}"
        data = response.json()
        
        assert "reviews" in data
        assert isinstance(data["reviews"], list)
        print(f"✓ Admin reviews retrieved - Count: {len(data['reviews'])}")
    
    def test_create_review_requires_admin(self):
        """POST /api/admin/reviews - Requires admin auth"""
        response = requests.post(f"{BASE_URL}/api/admin/reviews", json={
            "author_name": "Test Author",
            "rating": 5,
            "review_text": "Test review"
        })
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Create review endpoint correctly requires admin authentication")
    
    def test_create_review_with_admin_auth(self):
        """POST /api/admin/reviews - Create review with admin auth"""
        # Login as admin
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Create review
        review_data = {
            "author_name": f"TEST_Author_{uuid.uuid4().hex[:6]}",
            "business_name": "TEST Business",
            "rating": 5,
            "review_text": "This is a test review created during testing.",
            "tier": "growth"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/reviews",
            headers={"Authorization": f"Bearer {token}"},
            json=review_data
        )
        assert response.status_code == 200, f"Create review failed: {response.text}"
        data = response.json()
        
        assert data.get("status") == "created"
        assert "review" in data
        assert data["review"]["author_name"] == review_data["author_name"]
        assert data["review"]["rating"] == 5
        print(f"✓ Review created - ID: {data['review']['id']}")
        
        return data["review"]["id"]


class TestAdminEndpoints:
    """Test admin endpoints still work after refactoring"""
    
    def test_admin_clients_endpoint(self):
        """GET /api/admin/clients - Verify admin endpoints still work"""
        # Login as admin
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get clients
        response = requests.get(
            f"{BASE_URL}/api/admin/clients",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200, f"Get admin clients failed: {response.text}"
        data = response.json()
        
        assert "clients" in data
        assert isinstance(data["clients"], list)
        print(f"✓ Admin clients endpoint working - Count: {len(data['clients'])}")


class TestRouterIntegration:
    """Test that routers are properly integrated"""
    
    def test_auth_router_prefix(self):
        """Verify auth routes use /api/auth prefix"""
        # Test login endpoint
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        print("✓ Auth router prefix /api/auth working")
    
    def test_quiz_router_prefix(self):
        """Verify quiz routes use /api/quiz prefix"""
        # Test quiz submit endpoint
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json={
            "business_type": ["test"],
            "email": f"TEST_prefix_{uuid.uuid4().hex[:8]}@example.com"
        })
        assert response.status_code == 200
        print("✓ Quiz router prefix /api/quiz working")
    
    def test_reviews_router_prefix(self):
        """Verify reviews routes use /api prefix"""
        # Test public reviews endpoint
        response = requests.get(f"{BASE_URL}/api/reviews")
        assert response.status_code == 200
        print("✓ Reviews router prefix /api working")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
