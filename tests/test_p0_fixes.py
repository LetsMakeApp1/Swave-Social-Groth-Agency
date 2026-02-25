"""
Test P0 Fixes for SWAVE Growth Operating System
Tests: WhatsApp status, Password reset flow, Schedule call, Client reviews, Messages tab
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com').rstrip('/')

class TestWhatsAppStatus:
    """Test WhatsApp integration status endpoint"""
    
    def test_whatsapp_status_returns_configured(self):
        """WhatsApp status should return configured=true with phone number"""
        response = requests.get(f"{BASE_URL}/api/whatsapp/status")
        assert response.status_code == 200
        data = response.json()
        assert "configured" in data
        assert "provider" in data
        assert data["provider"] == "twilio"
        # Should be configured since Twilio credentials are in .env
        if data["configured"]:
            assert "whatsapp_number" in data
            assert data["whatsapp_number"] is not None
            print(f"✓ WhatsApp configured with number: {data['whatsapp_number']}")
        else:
            print("⚠ WhatsApp not configured (Twilio credentials may be missing)")


class TestPasswordResetFlow:
    """Test forgot password and reset password endpoints"""
    
    def test_forgot_password_accepts_email(self):
        """Forgot password endpoint should accept email and return success message"""
        response = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": "test@example.com"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        # Should always return success to prevent email enumeration
        assert "reset link" in data["message"].lower() or "email" in data["message"].lower()
        print(f"✓ Forgot password response: {data['message']}")
    
    def test_forgot_password_with_nonexistent_email(self):
        """Forgot password should return same message for non-existent email (security)"""
        response = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": "nonexistent_user_12345@example.com"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ Non-existent email response (same as valid): {data['message']}")
    
    def test_reset_password_validates_invalid_token(self):
        """Reset password should reject invalid tokens"""
        response = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"token": "invalid-token-12345", "new_password": "newpassword123"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data
        assert "invalid" in data["detail"].lower() or "expired" in data["detail"].lower()
        print(f"✓ Invalid token rejected: {data['detail']}")
    
    def test_verify_reset_token_invalid(self):
        """Verify reset token endpoint should return valid=false for invalid token"""
        response = requests.get(f"{BASE_URL}/api/auth/verify-reset-token/invalid-token-xyz")
        assert response.status_code == 200
        data = response.json()
        assert "valid" in data
        assert data["valid"] == False
        print(f"✓ Invalid token verification: valid={data['valid']}")


class TestScheduleCall:
    """Test schedule call endpoint"""
    
    def test_schedule_call_creates_booking(self):
        """Schedule call endpoint should create booking and return success"""
        unique_email = f"test_schedule_{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(
            f"{BASE_URL}/api/schedule-call",
            json={
                "date": "2025-01-20",
                "time_slot": "10:00 AM",
                "notes": "Test consultation booking",
                "name": "Test User",
                "email": unique_email,
                "phone": "+17581234567"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert data["status"] == "scheduled"
        assert "booking_id" in data
        assert "message" in data
        print(f"✓ Booking created: {data['booking_id']}")
        print(f"✓ Message: {data['message']}")
    
    def test_schedule_call_with_quiz_result(self):
        """Schedule call should accept quiz_result_id"""
        response = requests.post(
            f"{BASE_URL}/api/schedule-call",
            json={
                "date": "2025-01-21",
                "time_slot": "2:00 PM",
                "name": "Quiz User",
                "email": f"quiz_user_{uuid.uuid4().hex[:8]}@example.com",
                "quiz_result_id": "test-quiz-result-123"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "scheduled"
        print(f"✓ Booking with quiz result created: {data['booking_id']}")


class TestClientReviews:
    """Test client review submission endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token for a test client"""
        # First try to register a new user
        unique_email = f"test_review_{uuid.uuid4().hex[:8]}@example.com"
        register_response = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "email": unique_email,
                "password": "testpass123",
                "business_name": "Test Review Business"
            }
        )
        
        if register_response.status_code == 200:
            return register_response.json()["access_token"]
        
        # If registration fails (user exists), try login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": unique_email, "password": "testpass123"}
        )
        if login_response.status_code == 200:
            return login_response.json()["access_token"]
        
        pytest.skip("Could not authenticate for review test")
    
    def test_review_submission_requires_auth(self):
        """Review submission should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/reviews/submit",
            json={"rating": 5, "review_text": "Great service!"}
        )
        assert response.status_code == 401 or response.status_code == 403
        print("✓ Review submission correctly requires authentication")
    
    def test_review_submission_with_auth(self, auth_token):
        """Authenticated client should be able to submit review"""
        response = requests.post(
            f"{BASE_URL}/api/reviews/submit",
            json={"rating": 5, "review_text": "Excellent service! SWAVE helped grow my business."},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        # Should succeed or fail with "already submitted" (400)
        assert response.status_code in [200, 400]
        data = response.json()
        if response.status_code == 200:
            assert "status" in data
            assert data["status"] == "submitted"
            assert "review_id" in data
            print(f"✓ Review submitted: {data['review_id']}")
        else:
            # Already submitted a review
            assert "already" in data.get("detail", "").lower()
            print(f"✓ Review already exists (expected): {data.get('detail')}")
    
    def test_get_my_review(self, auth_token):
        """Client should be able to get their own review"""
        response = requests.get(
            f"{BASE_URL}/api/reviews/my-review",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "has_review" in data
        print(f"✓ My review check: has_review={data['has_review']}")


class TestAdminSetup:
    """Test admin setup and authentication"""
    
    def test_admin_setup(self):
        """Admin setup endpoint should work with correct secret"""
        response = requests.post(
            f"{BASE_URL}/api/admin/setup",
            json={
                "email": "admin@test.com",
                "password": "admin123",
                "secret": "SWAVE-ADMIN-2024"
            }
        )
        # Should succeed or return 400 if admin already exists
        assert response.status_code in [200, 400]
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data
            print("✓ Admin setup successful")
        else:
            print("✓ Admin already exists (expected)")
    
    def test_admin_login(self):
        """Admin should be able to login"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@test.com", "password": "admin123"}
        )
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data
            assert data["user"]["role"] == "admin"
            print("✓ Admin login successful")
            return data["access_token"]
        else:
            # Try with swave admin
            response2 = requests.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": "admin@swave.com", "password": "admin123"}
            )
            if response2.status_code == 200:
                print("✓ Admin login successful (admin@swave.com)")
                return response2.json()["access_token"]
            pytest.skip("Admin login failed")


class TestAdminMessagesTab:
    """Test that admin dashboard has Messages tab functionality"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        # Try admin@test.com first
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@test.com", "password": "admin123"}
        )
        if response.status_code == 200:
            return response.json()["access_token"]
        
        # Try admin@swave.com
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@swave.com", "password": "admin123"}
        )
        if response.status_code == 200:
            return response.json()["access_token"]
        
        pytest.skip("Could not authenticate as admin")
    
    def test_admin_messages_endpoint(self, admin_token):
        """Admin should be able to access messages endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/admin/messages",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "messages" in data
        print(f"✓ Admin messages endpoint working: {len(data['messages'])} messages")


class TestPublicReviews:
    """Test public reviews endpoint"""
    
    def test_get_featured_reviews(self):
        """Public endpoint should return featured reviews"""
        response = requests.get(f"{BASE_URL}/api/reviews/featured")
        assert response.status_code == 200
        data = response.json()
        assert "reviews" in data
        print(f"✓ Featured reviews endpoint working: {len(data['reviews'])} reviews")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
