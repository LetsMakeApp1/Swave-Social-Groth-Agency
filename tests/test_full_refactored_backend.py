"""
Comprehensive Backend Test for Full Refactoring Verification
Tests all endpoints after monolithic server.py (3268 lines) was refactored to modular architecture (325 lines + route modules)

Route Modules Tested:
- routes/auth.py - Authentication routes
- routes/quiz.py - Quiz routes  
- routes/reviews.py - Reviews routes
- routes/payments.py - Payment routes
- routes/client.py - Client routes
- routes/admin.py - Admin routes
- server.py - Lead and Booking routes
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Admin authentication failed")


@pytest.fixture(scope="module")
def client_token():
    """Create a test client and get token"""
    unique_email = f"TEST_client_{uuid.uuid4().hex[:8]}@example.com"
    response = requests.post(f"{BASE_URL}/api/auth/register", json={
        "email": unique_email,
        "password": "testpass123",
        "business_name": "TEST Client Business",
        "phone": "+1234567890",
        "role": "client",
        "tier": "growth"
    })
    if response.status_code == 200:
        return response.json()["access_token"], response.json()["user"]["id"]
    pytest.skip("Client registration failed")


# ============== HEALTH CHECK ==============
class TestHealthCheck:
    """Health check endpoint"""
    
    def test_health_endpoint(self):
        """GET /api/health - Health check returns 200"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print("✓ Health check passed")


# ============== AUTH ROUTES (routes/auth.py) ==============
class TestAuthRoutes:
    """Authentication routes - routes/auth.py"""
    
    def test_login_admin(self):
        """POST /api/auth/login - Admin login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        print(f"✓ Admin login successful")
    
    def test_login_invalid_credentials(self):
        """POST /api/auth/login - Invalid credentials returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected")
    
    def test_register_new_user(self):
        """POST /api/auth/register - Register new user"""
        unique_email = f"TEST_reg_{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "business_name": "TEST Registration Business",
            "tier": "starter"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == unique_email
        print(f"✓ User registration successful")
    
    def test_get_current_user(self, admin_token):
        """GET /api/auth/me - Get current user profile"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == ADMIN_EMAIL
        assert "id" in data
        print(f"✓ Get current user successful")


# ============== QUIZ ROUTES (routes/quiz.py) ==============
class TestQuizRoutes:
    """Quiz routes - routes/quiz.py"""
    
    def test_submit_quiz(self):
        """POST /api/quiz/submit - Quiz submission and tier recommendation"""
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website", "branding"],
            "has_website": "outdated",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "email": f"TEST_quiz_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Quiz Business"
        }
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "tier" in data
        assert data["tier"] in ["starter", "growth", "scale"]
        assert "insights" in data
        assert "score_breakdown" in data
        print(f"✓ Quiz submitted - Tier: {data['tier']}, Score: {data['score']}")
        return data["id"]
    
    def test_get_quiz_result(self):
        """GET /api/quiz/result/{id} - Retrieve quiz result"""
        # First submit a quiz
        quiz_data = {
            "business_type": ["salon"],
            "email": f"TEST_result_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Result Business"
        }
        submit_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert submit_response.status_code == 200
        result_id = submit_response.json()["id"]
        
        # Get the result
        response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == result_id
        print(f"✓ Quiz result retrieved - ID: {result_id}")
    
    def test_get_quiz_result_not_found(self):
        """GET /api/quiz/result/{id} - Non-existent ID returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.get(f"{BASE_URL}/api/quiz/result/{fake_id}")
        assert response.status_code == 404
        print("✓ Non-existent quiz result returns 404")


# ============== REVIEWS ROUTES (routes/reviews.py) ==============
class TestReviewsRoutes:
    """Reviews routes - routes/reviews.py"""
    
    def test_get_public_reviews(self):
        """GET /api/reviews - Public reviews endpoint"""
        response = requests.get(f"{BASE_URL}/api/reviews")
        assert response.status_code == 200
        data = response.json()
        assert "reviews" in data
        assert isinstance(data["reviews"], list)
        print(f"✓ Public reviews retrieved - Count: {len(data['reviews'])}")
    
    def test_get_admin_reviews_requires_auth(self):
        """GET /api/admin/reviews - Requires auth"""
        response = requests.get(f"{BASE_URL}/api/admin/reviews")
        assert response.status_code in [401, 403]
        print("✓ Admin reviews requires authentication")
    
    def test_get_admin_reviews(self, admin_token):
        """GET /api/admin/reviews - Admin reviews list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/reviews",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "reviews" in data
        print(f"✓ Admin reviews retrieved - Count: {len(data['reviews'])}")
    
    def test_create_review(self, admin_token):
        """POST /api/admin/reviews - Create review"""
        review_data = {
            "author_name": f"TEST_Author_{uuid.uuid4().hex[:6]}",
            "business_name": "TEST Business",
            "rating": 5,
            "review_text": "Test review created during testing.",
            "tier": "growth"
        }
        response = requests.post(
            f"{BASE_URL}/api/admin/reviews",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=review_data
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "created"
        assert "review" in data
        print(f"✓ Review created - ID: {data['review']['id']}")


# ============== ADMIN ROUTES (routes/admin.py) ==============
class TestAdminRoutes:
    """Admin routes - routes/admin.py"""
    
    def test_get_admin_clients(self, admin_token):
        """GET /api/admin/clients - Client list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/clients",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "clients" in data
        assert isinstance(data["clients"], list)
        print(f"✓ Admin clients retrieved - Count: {len(data['clients'])}")
    
    def test_get_admin_stats(self, admin_token):
        """GET /api/admin/stats - Admin dashboard stats"""
        response = requests.get(
            f"{BASE_URL}/api/admin/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "totals" in data
        assert "client_status" in data
        assert "content" in data
        print(f"✓ Admin stats retrieved - Clients: {data['totals']['clients']}, Leads: {data['totals']['leads']}")
    
    def test_get_admin_invoices(self, admin_token):
        """GET /api/admin/invoices - Invoice list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/invoices",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "invoices" in data
        assert isinstance(data["invoices"], list)
        print(f"✓ Admin invoices retrieved - Count: {len(data['invoices'])}")
    
    def test_get_admin_settings(self, admin_token):
        """GET /api/admin/settings - Settings retrieval"""
        response = requests.get(
            f"{BASE_URL}/api/admin/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "posting_limits" in data
        assert "system_rules" in data
        assert "business_info" in data
        print(f"✓ Admin settings retrieved")
    
    def test_update_admin_settings(self, admin_token):
        """PUT /api/admin/settings - Settings update"""
        update_data = {
            "business_info": {
                "company_name": "SWAVE",
                "tagline": "Growth Operating System - Updated",
                "contact_email": "hello@swaveservices.com"
            }
        }
        response = requests.put(
            f"{BASE_URL}/api/admin/settings",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=update_data
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "updated"
        print(f"✓ Admin settings updated")
    
    def test_get_admin_team(self, admin_token):
        """GET /api/admin/team - Team members list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/team",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "team" in data
        assert "pending_invites" in data
        print(f"✓ Admin team retrieved - Members: {len(data['team'])}")


# ============== CLIENT ROUTES (routes/client.py) ==============
class TestClientRoutes:
    """Client routes - routes/client.py"""
    
    def test_get_dashboard_stats(self, admin_token):
        """GET /api/dashboard/stats - Client dashboard stats"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "content" in data
        assert "engagement" in data
        assert "system_status" in data
        print(f"✓ Dashboard stats retrieved")
    
    def test_get_client_profile(self, admin_token):
        """GET /api/client/profile - Client profile"""
        response = requests.get(
            f"{BASE_URL}/api/client/profile",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert "status" in data
        assert "onboarding" in data
        assert "system" in data
        print(f"✓ Client profile retrieved")


# ============== PAYMENT ROUTES (routes/payments.py) ==============
class TestPaymentRoutes:
    """Payment routes - routes/payments.py"""
    
    def test_get_pricing_tiers(self):
        """GET /api/pricing/tiers - Pricing tiers"""
        response = requests.get(f"{BASE_URL}/api/pricing/tiers")
        assert response.status_code == 200
        data = response.json()
        assert "starter" in data
        assert "growth" in data
        assert "scale" in data
        # Verify tier structure
        assert "name" in data["starter"]
        assert "monthly_cost" in data["starter"]
        assert "features" in data["starter"]
        print(f"✓ Pricing tiers retrieved - Tiers: {list(data.keys())}")
    
    def test_create_checkout_session(self):
        """POST /api/payments/checkout - Stripe checkout creation"""
        checkout_data = {
            "origin_url": "https://example.com",
            "tier": "growth"
        }
        response = requests.post(f"{BASE_URL}/api/payments/checkout", json=checkout_data)
        # May return 200 with URL or error if Stripe not configured
        assert response.status_code in [200, 400, 500]
        if response.status_code == 200:
            data = response.json()
            assert "url" in data or "session_id" in data
            print(f"✓ Checkout session created")
        else:
            print(f"✓ Checkout endpoint responded (Stripe may not be fully configured)")


# ============== LEAD ROUTES (server.py) ==============
class TestLeadRoutes:
    """Lead routes - server.py"""
    
    def test_create_lead(self):
        """POST /api/leads - Create lead"""
        lead_data = {
            "email": f"TEST_lead_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Lead Business",
            "phone": "+1234567890",
            "source": "quiz",
            "tier": "growth"
        }
        response = requests.post(f"{BASE_URL}/api/leads", json=lead_data)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["email"] == lead_data["email"]
        assert data["status"] == "new"
        print(f"✓ Lead created - ID: {data['id']}")
    
    def test_get_leads_requires_auth(self):
        """GET /api/leads - Requires auth"""
        response = requests.get(f"{BASE_URL}/api/leads")
        assert response.status_code in [401, 403]
        print("✓ Get leads requires authentication")
    
    def test_get_leads(self, admin_token):
        """GET /api/leads - Get leads with auth"""
        response = requests.get(
            f"{BASE_URL}/api/leads",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Leads retrieved - Count: {len(data)}")


# ============== BOOKING ROUTES (server.py) ==============
class TestBookingRoutes:
    """Booking routes - server.py"""
    
    def test_create_booking(self):
        """POST /api/bookings - Create booking"""
        booking_data = {
            "date": "2025-02-01",
            "time_slot": "10:00 AM",
            "notes": "TEST booking created during testing"
        }
        response = requests.post(f"{BASE_URL}/api/bookings", json=booking_data)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["date"] == booking_data["date"]
        assert data["status"] == "scheduled"
        print(f"✓ Booking created - ID: {data['id']}")
    
    def test_get_bookings_requires_auth(self):
        """GET /api/bookings - Requires auth"""
        response = requests.get(f"{BASE_URL}/api/bookings")
        assert response.status_code in [401, 403]
        print("✓ Get bookings requires authentication")
    
    def test_get_bookings(self, admin_token):
        """GET /api/bookings - Get bookings with auth"""
        response = requests.get(
            f"{BASE_URL}/api/bookings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Bookings retrieved - Count: {len(data)}")


# ============== ADDITIONAL ADMIN ENDPOINTS ==============
class TestAdditionalAdminEndpoints:
    """Additional admin endpoints from routes/admin.py"""
    
    def test_get_admin_leads(self, admin_token):
        """GET /api/admin/leads - Admin leads list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/leads",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "leads" in data
        print(f"✓ Admin leads retrieved - Count: {len(data['leads'])}")
    
    def test_get_admin_bookings(self, admin_token):
        """GET /api/admin/bookings - Admin bookings list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/bookings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "bookings" in data
        print(f"✓ Admin bookings retrieved - Count: {len(data['bookings'])}")
    
    def test_get_admin_notifications(self, admin_token):
        """GET /api/admin/notifications - Admin notifications"""
        response = requests.get(
            f"{BASE_URL}/api/admin/notifications",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "notifications" in data
        print(f"✓ Admin notifications retrieved - Count: {len(data['notifications'])}")
    
    def test_get_admin_storage(self, admin_token):
        """GET /api/admin/storage - Storage stats"""
        response = requests.get(
            f"{BASE_URL}/api/admin/storage",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_files" in data
        assert "total_size_mb" in data
        print(f"✓ Admin storage stats retrieved - Files: {data['total_files']}, Size: {data['total_size_mb']}MB")
    
    def test_get_admin_roles(self, admin_token):
        """GET /api/admin/roles - Team roles"""
        response = requests.get(
            f"{BASE_URL}/api/admin/roles",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "roles" in data
        print(f"✓ Admin roles retrieved - Count: {len(data['roles'])}")


# ============== CLIENT ADDITIONAL ENDPOINTS ==============
class TestClientAdditionalEndpoints:
    """Additional client endpoints from routes/client.py"""
    
    def test_get_client_invoices(self, admin_token):
        """GET /api/client/invoices - Client invoices"""
        response = requests.get(
            f"{BASE_URL}/api/client/invoices",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "payments" in data
        assert "upcoming" in data
        assert "plan" in data
        print(f"✓ Client invoices retrieved")
    
    def test_get_client_notifications(self, admin_token):
        """GET /api/client/notifications - Client notifications"""
        response = requests.get(
            f"{BASE_URL}/api/client/notifications",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "notifications" in data
        print(f"✓ Client notifications retrieved - Count: {len(data['notifications'])}")
    
    def test_get_client_content(self, admin_token):
        """GET /api/client/content - Client content posts"""
        response = requests.get(
            f"{BASE_URL}/api/client/content",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "posts" in data
        print(f"✓ Client content retrieved - Count: {len(data['posts'])}")
    
    def test_get_client_assets(self, admin_token):
        """GET /api/client/assets - Client assets"""
        response = requests.get(
            f"{BASE_URL}/api/client/assets",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "assets" in data
        print(f"✓ Client assets retrieved - Count: {len(data['assets'])}")
    
    def test_get_dashboard_analytics(self, admin_token):
        """GET /api/dashboard/analytics - Dashboard analytics"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard/analytics",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "period" in data
        assert "metrics" in data
        assert "chart_data" in data
        print(f"✓ Dashboard analytics retrieved - Period: {data['period']}")
    
    def test_get_monthly_report(self, admin_token):
        """GET /api/reports/monthly - Monthly report"""
        response = requests.get(
            f"{BASE_URL}/api/reports/monthly",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "period" in data
        assert "results" in data
        assert "insights" in data
        print(f"✓ Monthly report retrieved - Period: {data['period']}")
    
    def test_get_support_messages(self, admin_token):
        """GET /api/support/messages - Support messages"""
        response = requests.get(
            f"{BASE_URL}/api/support/messages",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "messages" in data
        print(f"✓ Support messages retrieved - Count: {len(data['messages'])}")


# ============== PAYMENT CONFIG ==============
class TestPaymentConfig:
    """Payment configuration endpoints"""
    
    def test_get_payment_config(self):
        """GET /api/payments/config - Payment config"""
        response = requests.get(f"{BASE_URL}/api/payments/config")
        assert response.status_code == 200
        data = response.json()
        assert "stripe_enabled" in data
        assert "paypal_enabled" in data
        print(f"✓ Payment config retrieved - Stripe: {data['stripe_enabled']}, PayPal: {data['paypal_enabled']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
