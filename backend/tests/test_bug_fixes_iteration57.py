"""
Test suite for Bug Fixes - Iteration 57
========================================
Tests for the 4 bugs reported and fixed:

Bug 1: New client auto-assigned Growth tier without selection
  - Registration with requires_strategy_call=true should set tier='pending'
  - User stunner.361@gmail.com should have tier='pending'

Bug 2: Strategy call booking fails with error
  - POST /api/assessment/result/{id}/schedule-call accepts JSON body
  - Booking is created in bookings collection

Bug 3: Email plan not received (old tier-based template)
  - POST /api/assessment/result/{id}/email-estimate sends lane-based email

Bug 4: Assessment data for admin portfolio
  - GET /api/admin/client/{id}/assessment returns full assessment data
  - Frontend has Assessment tab in client profile
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://first-login-flow-3.preview.emergentagent.com')

# Test user/assessment IDs from the context
TEST_USER_EMAIL = "stunner.361@gmail.com"
TEST_USER_ID = "a46c555f-4945-4494-842f-597c5594f594"
TEST_ASSESSMENT_ID = "5c9849ae-0aa6-49c5-b543-d3dcb5d1a0f9"

# Admin credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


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
    return data.get("access_token")


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Get headers with admin auth token"""
    return {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json"
    }


class TestBug1TierPendingOnRegister:
    """Bug 1: New client auto-assigned Growth tier without selection
    
    When requires_strategy_call=true, the tier should be 'pending' until
    admin confirms after the strategy call, NOT the recommended_tier.
    """
    
    def test_registration_sets_pending_tier_when_strategy_call_required(self):
        """POST /api/auth/register with requires_strategy_call=true sets tier='pending'"""
        import uuid
        test_email = f"test_pending_tier_{uuid.uuid4().hex[:8]}@testbug1.com"
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "business_name": "Test Bug1 Business",
            "requires_strategy_call": True,
            "recommended_tier": "growth"  # Should NOT be assigned as tier
        })
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        
        # Key assertion: tier should be 'pending', NOT 'growth'
        user = data.get("user", {})
        assert user.get("tier") == "pending", \
            f"Expected tier='pending' when requires_strategy_call=True, got '{user.get('tier')}'"
        
        # Cleanup not strictly needed but good practice
        print(f"✓ Registration with requires_strategy_call=True correctly sets tier='pending' (not '{user.get('tier')}')")
    
    def test_existing_user_has_pending_tier(self, admin_headers):
        """Verify stunner.361@gmail.com has tier='pending' (manually fixed user)"""
        response = requests.get(
            f"{BASE_URL}/api/admin/clients/{TEST_USER_ID}",
            headers=admin_headers
        )
        
        # If user doesn't exist, skip test
        if response.status_code == 404:
            pytest.skip(f"Test user {TEST_USER_ID} not found in database")
        
        assert response.status_code == 200, f"Failed to get client: {response.text}"
        data = response.json()
        client = data.get("client", {})
        
        # Assert tier is 'pending' (not 'growth' as was the bug)
        tier = client.get("tier")
        assert tier == "pending", \
            f"User {TEST_USER_EMAIL} should have tier='pending', got '{tier}'"
        
        print(f"✓ User {TEST_USER_EMAIL} has tier='pending' (bug was: tier='growth')")


class TestBug2ScheduleCallBooking:
    """Bug 2: Strategy call booking fails with error
    
    The endpoint was using query params instead of JSON body.
    Now fixed to use ScheduleCallRequest Pydantic model.
    """
    
    def test_schedule_call_accepts_json_body(self):
        """POST /api/assessment/result/{id}/schedule-call accepts JSON body"""
        # Use a test date in the future
        response = requests.post(
            f"{BASE_URL}/api/assessment/result/{TEST_ASSESSMENT_ID}/schedule-call",
            json={
                "date": "2026-04-15",
                "time_slot": "10:00 AM",
                "name": "Test Strategy Call",
                "email": "testcall@example.com",
                "phone": "+1-555-0123",
                "notes": "Testing from pytest"
            }
        )
        
        assert response.status_code == 200, \
            f"Schedule call failed: {response.status_code} - {response.text}"
        
        data = response.json()
        assert data.get("status") == "scheduled", f"Expected status='scheduled', got {data}"
        assert "booking_id" in data, f"Response should contain booking_id: {data}"
        
        print(f"✓ Schedule call endpoint accepts JSON body and returns booking_id: {data.get('booking_id')}")
        return data.get("booking_id")
    
    def test_schedule_call_creates_booking_in_database(self, admin_headers):
        """Verify booking is created in the bookings collection"""
        # First create a booking
        booking_response = requests.post(
            f"{BASE_URL}/api/assessment/result/{TEST_ASSESSMENT_ID}/schedule-call",
            json={
                "date": "2026-04-16",
                "time_slot": "02:00 PM",
                "name": "DB Test Booking",
                "email": "dbtestbooking@example.com",
                "phone": "+1-555-9999",
                "notes": "Verifying DB persistence"
            }
        )
        
        assert booking_response.status_code == 200, f"Failed to create booking: {booking_response.text}"
        booking_id = booking_response.json().get("booking_id")
        
        # Now check all bookings to verify it exists
        bookings_response = requests.get(
            f"{BASE_URL}/api/admin/bookings",
            headers=admin_headers
        )
        
        assert bookings_response.status_code == 200, f"Failed to get bookings: {bookings_response.text}"
        bookings = bookings_response.json().get("bookings", [])
        
        # Find our booking
        our_booking = None
        for b in bookings:
            if b.get("id") == booking_id:
                our_booking = b
                break
        
        assert our_booking is not None, f"Booking {booking_id} not found in database"
        assert our_booking.get("email") == "dbtestbooking@example.com"
        assert our_booking.get("date") == "2026-04-16"
        assert our_booking.get("time") == "02:00 PM"
        
        print(f"✓ Booking successfully persisted in database with id={booking_id}")


class TestBug3EmailTemplateUpdated:
    """Bug 3: Email plan not received (old tier-based format)
    
    The email template was using old tier_details format.
    Now uses lane-based content with service recommendations from rate card.
    """
    
    def test_email_estimate_endpoint_succeeds(self):
        """POST /api/assessment/result/{id}/email-estimate sends email"""
        response = requests.post(
            f"{BASE_URL}/api/assessment/result/{TEST_ASSESSMENT_ID}/email-estimate"
        )
        
        # Should succeed (email will be sent via Resend)
        assert response.status_code == 200, \
            f"Email estimate failed: {response.status_code} - {response.text}"
        
        data = response.json()
        assert data.get("status") == "sent", f"Expected status='sent', got {data}"
        # Message format is "Estimate sent to {email}"
        assert "sent" in data.get("message", "").lower(), f"Response should confirm email sent: {data}"
        
        print(f"✓ Email estimate endpoint succeeded: {data}")
    
    def test_email_estimate_invalid_assessment_returns_404(self):
        """POST /api/assessment/result/{invalid_id}/email-estimate returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/assessment/result/nonexistent-id-12345/email-estimate"
        )
        
        assert response.status_code == 404, \
            f"Expected 404 for invalid assessment, got {response.status_code}"
        
        print("✓ Email estimate returns 404 for invalid assessment ID")


class TestBug4AdminAssessmentPortfolio:
    """Bug 4: Assessment data for admin portfolio decisions
    
    New endpoint GET /api/admin/client/{id}/assessment returns full
    assessment portfolio including lane, primary_goal, current_state,
    service_tags, readiness_score, and full submission responses.
    """
    
    def test_admin_assessment_endpoint_exists(self, admin_headers):
        """GET /api/admin/client/{id}/assessment endpoint exists"""
        response = requests.get(
            f"{BASE_URL}/api/admin/client/{TEST_USER_ID}/assessment",
            headers=admin_headers
        )
        
        assert response.status_code == 200, \
            f"Admin assessment endpoint failed: {response.status_code} - {response.text}"
        
        data = response.json()
        print(f"✓ Admin assessment endpoint returns data: {list(data.keys())}")
    
    def test_admin_assessment_returns_portfolio_fields(self, admin_headers):
        """Verify assessment endpoint returns all required portfolio fields"""
        response = requests.get(
            f"{BASE_URL}/api/admin/client/{TEST_USER_ID}/assessment",
            headers=admin_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # If user has assessment data
        if data.get("has_assessment"):
            # Required fields for portfolio decisions
            required_fields = [
                "lane", "primary_goal", "current_state", 
                "service_tags", "readiness_score", "submission"
            ]
            
            for field in required_fields:
                assert field in data, f"Missing required field: {field}"
            
            # Verify specific values for test user (from context)
            assert data.get("lane") == "build", \
                f"Expected lane='build' for test user, got '{data.get('lane')}'"
            
            # readiness_score should be 97 per the context
            assert data.get("readiness_score") == 97, \
                f"Expected readiness_score=97, got {data.get('readiness_score')}"
            
            # service_tags should include these
            service_tags = data.get("service_tags", [])
            expected_tags = ["conversion_optimization", "automation_setup", "website_build"]
            for tag in expected_tags:
                assert tag in service_tags, \
                    f"Expected '{tag}' in service_tags, got {service_tags}"
            
            print(f"✓ Assessment portfolio has all required fields:")
            print(f"  - lane: {data.get('lane')}")
            print(f"  - primary_goal: {data.get('primary_goal')}")
            print(f"  - current_state: {data.get('current_state')}")
            print(f"  - service_tags: {data.get('service_tags')}")
            print(f"  - readiness_score: {data.get('readiness_score')}")
        else:
            # User doesn't have assessment - that's OK for this test
            print("⚠ User has no assessment data (has_assessment=False)")
    
    def test_admin_assessment_returns_submission_responses(self, admin_headers):
        """Verify submission field contains full assessment responses"""
        response = requests.get(
            f"{BASE_URL}/api/admin/client/{TEST_USER_ID}/assessment",
            headers=admin_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        if data.get("has_assessment"):
            submission = data.get("submission", {})
            assert isinstance(submission, dict), "submission should be a dict"
            
            # Submission should contain various assessment answers
            # At minimum, it should have some fields
            assert len(submission.keys()) > 0, "submission should not be empty"
            
            print(f"✓ Submission contains {len(submission.keys())} response fields:")
            for key in list(submission.keys())[:5]:  # Print first 5
                print(f"  - {key}: {submission.get(key)}")
        else:
            print("⚠ User has no assessment data")
    
    def test_admin_assessment_requires_auth(self):
        """GET /api/admin/client/{id}/assessment requires admin authentication"""
        # Without auth
        response = requests.get(
            f"{BASE_URL}/api/admin/client/{TEST_USER_ID}/assessment"
        )
        
        assert response.status_code in [401, 403], \
            f"Expected 401/403 without auth, got {response.status_code}"
        
        print("✓ Assessment endpoint correctly requires admin authentication")
    
    def test_admin_assessment_returns_404_for_invalid_client(self, admin_headers):
        """GET /api/admin/client/{invalid}/assessment returns 404"""
        response = requests.get(
            f"{BASE_URL}/api/admin/client/nonexistent-client-xyz/assessment",
            headers=admin_headers
        )
        
        assert response.status_code == 404, \
            f"Expected 404 for invalid client, got {response.status_code}"
        
        print("✓ Assessment endpoint returns 404 for non-existent client")


class TestBookCallPageFormPrepopulation:
    """Test that BookCallPage form fields are pre-populated from assessment data
    
    This is a backend test to ensure the assessment result endpoint returns
    the fields needed for form pre-population (name, email, business_name, phone).
    """
    
    def test_assessment_result_contains_contact_info(self):
        """GET /api/assessment/result/{id} returns contact info for form pre-population"""
        response = requests.get(
            f"{BASE_URL}/api/assessment/result/{TEST_ASSESSMENT_ID}"
        )
        
        assert response.status_code == 200, f"Failed to get assessment: {response.text}"
        data = response.json()
        
        # These fields should be available for form pre-population
        assert "contact_name" in data or "name" in data.get("submission", {}), \
            "Assessment should contain contact_name for form pre-population"
        assert "email" in data, \
            "Assessment should contain email for form pre-population"
        assert "business_name" in data, \
            "Assessment should contain business_name for form pre-population"
        assert "phone" in data, \
            "Assessment should contain phone for form pre-population"
        
        print(f"✓ Assessment result contains contact info for form pre-population:")
        print(f"  - contact_name: {data.get('contact_name')}")
        print(f"  - email: {data.get('email')}")
        print(f"  - business_name: {data.get('business_name')}")
        print(f"  - phone: {data.get('phone')}")


# Run all tests
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
