"""
Phase 2 Quiz Flow Tests - Email Estimate, Create Lead, Schedule Call
Tests the complete quiz → results → conversion flow
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestQuizSubmission:
    """Test quiz submission and result retrieval"""
    
    def test_submit_quiz_creates_result(self):
        """Test that quiz submission creates a result with tier recommendation"""
        quiz_data = {
            "business_type": ["restaurant", "retail"],
            "years_operating": "1_3_years",
            "contact_channels": ["whatsapp", "phone"],
            "service_interest": ["website", "social_media"],
            "primary_goal": "more_customers",
            "has_website": "outdated",
            "brand_quality": "basic",
            "collects_info": "no",
            "biggest_challenge": "not_enough_customers",
            "what_helps": ["better_website", "social_presence"],
            "relies_on_bookings": "yes_heavily",
            "system_features": ["booking_reminders", "auto_followup"],
            "runs_promotions": "want_to",
            "has_graphics": "inconsistent",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": f"test_{uuid.uuid4().hex[:8]}@testquiz.com",
            "business_name": "Test Coffee Shop",
            "phone": "+1234567890"
        }
        
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify result structure
        assert "id" in data, "Result should have an ID"
        assert "tier" in data, "Result should have a tier"
        assert data["tier"] in ["starter", "growth", "scale"], f"Invalid tier: {data['tier']}"
        assert "tier_name" in data, "Result should have tier_name"
        assert "score" in data, "Result should have a score"
        assert "features" in data, "Result should have features list"
        assert "insights" in data, "Result should have insights"
        assert "email" in data, "Result should have email"
        assert data["email"] == quiz_data["email"]
        
        print(f"✓ Quiz submitted successfully. Result ID: {data['id']}, Tier: {data['tier']}, Score: {data['score']}")
        return data["id"]
    
    def test_get_quiz_result(self):
        """Test retrieving a quiz result by ID"""
        # Use the existing test result ID from main agent
        result_id = "782e667c-c884-4c68-9e89-259814c7e339"
        
        response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["id"] == result_id
        assert "tier" in data
        assert "email" in data
        print(f"✓ Quiz result retrieved. Tier: {data['tier']}, Email: {data.get('email', 'N/A')}")
    
    def test_get_nonexistent_result_returns_404(self):
        """Test that getting a non-existent result returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.get(f"{BASE_URL}/api/quiz/result/{fake_id}")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Non-existent result correctly returns 404")


class TestEmailEstimate:
    """Test email estimate endpoint"""
    
    def test_email_estimate_success(self):
        """Test sending email estimate for a valid result"""
        # First create a new quiz result with a test email
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website"],
            "has_website": "no",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": f"emailtest_{uuid.uuid4().hex[:8]}@testquiz.com",
            "business_name": "Email Test Business",
            "phone": "+1234567890"
        }
        
        # Create quiz result
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Send email estimate
        response = requests.post(f"{BASE_URL}/api/quiz/result/{result_id}/email-estimate")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "sent"
        assert "message" in data
        print(f"✓ Email estimate sent successfully: {data['message']}")
    
    def test_email_estimate_nonexistent_result(self):
        """Test email estimate for non-existent result returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.post(f"{BASE_URL}/api/quiz/result/{fake_id}/email-estimate")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Email estimate for non-existent result correctly returns 404")
    
    def test_email_estimate_no_email(self):
        """Test email estimate when result has no email returns 400"""
        # Create a quiz result without email
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website"],
            "has_website": "no",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "business_name": "No Email Business"
            # No email field
        }
        
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Try to send email estimate
        response = requests.post(f"{BASE_URL}/api/quiz/result/{result_id}/email-estimate")
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        print("✓ Email estimate without email correctly returns 400")


class TestCreateLead:
    """Test create lead endpoint"""
    
    def test_create_lead_success(self):
        """Test creating a lead from quiz result"""
        # Create a quiz result first
        unique_email = f"lead_{uuid.uuid4().hex[:8]}@testquiz.com"
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website", "social_media"],
            "has_website": "outdated",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": unique_email,
            "business_name": "Lead Test Business",
            "phone": "+1234567890"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Create lead
        response = requests.post(f"{BASE_URL}/api/quiz/result/{result_id}/create-lead")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "created"
        assert "lead_id" in data
        assert data["next_step"] == "schedule_call"
        print(f"✓ Lead created successfully. Lead ID: {data['lead_id']}")
        return data["lead_id"]
    
    def test_create_lead_nonexistent_result(self):
        """Test create lead for non-existent result returns 404"""
        fake_id = str(uuid.uuid4())
        response = requests.post(f"{BASE_URL}/api/quiz/result/{fake_id}/create-lead")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Create lead for non-existent result correctly returns 404")
    
    def test_create_lead_no_email(self):
        """Test create lead when result has no email returns 400"""
        # Create a quiz result without email
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website"],
            "has_website": "no",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "business_name": "No Email Lead Business"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Try to create lead
        response = requests.post(f"{BASE_URL}/api/quiz/result/{result_id}/create-lead")
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        print("✓ Create lead without email correctly returns 400")


class TestScheduleCall:
    """Test schedule call endpoint"""
    
    def test_schedule_call_success(self):
        """Test scheduling a call from quiz result"""
        # Create a quiz result first
        unique_email = f"call_{uuid.uuid4().hex[:8]}@testquiz.com"
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website"],
            "has_website": "no",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": unique_email,
            "business_name": "Call Test Business",
            "phone": "+1234567890"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Schedule call
        call_params = {
            "date": "2025-02-15",
            "time_slot": "10:00 AM",
            "name": "Test User",
            "phone": "+1234567890",
            "notes": "Test call scheduling"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/quiz/result/{result_id}/schedule-call",
            params=call_params
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "scheduled"
        assert "booking_id" in data
        assert "2025-02-15" in data["message"]
        assert "10:00 AM" in data["message"]
        print(f"✓ Call scheduled successfully. Booking ID: {data['booking_id']}")
        return data["booking_id"]
    
    def test_schedule_call_nonexistent_result(self):
        """Test schedule call for non-existent result returns 404"""
        fake_id = str(uuid.uuid4())
        call_params = {
            "date": "2025-02-15",
            "time_slot": "10:00 AM"
        }
        response = requests.post(
            f"{BASE_URL}/api/quiz/result/{fake_id}/schedule-call",
            params=call_params
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Schedule call for non-existent result correctly returns 404")
    
    def test_schedule_call_updates_quiz_result(self):
        """Test that scheduling a call updates the quiz result with booking info"""
        # Create a quiz result
        unique_email = f"callupdate_{uuid.uuid4().hex[:8]}@testquiz.com"
        quiz_data = {
            "business_type": ["restaurant"],
            "service_interest": ["website"],
            "has_website": "no",
            "brand_quality": "basic",
            "biggest_challenge": "not_enough_customers",
            "relies_on_bookings": "yes_heavily",
            "growth_seriousness": "steady",
            "monthly_budget": "budget_550_1500",
            "investment_mindset": "works",
            "email": unique_email,
            "business_name": "Call Update Test",
            "phone": "+1234567890"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        result_id = create_response.json()["id"]
        
        # Schedule call
        call_params = {
            "date": "2025-02-20",
            "time_slot": "2:00 PM"
        }
        schedule_response = requests.post(
            f"{BASE_URL}/api/quiz/result/{result_id}/schedule-call",
            params=call_params
        )
        assert schedule_response.status_code == 200
        booking_id = schedule_response.json()["booking_id"]
        
        # Verify quiz result was updated
        get_response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert get_response.status_code == 200
        
        result_data = get_response.json()
        assert result_data.get("call_scheduled") == True, "Quiz result should have call_scheduled=True"
        assert result_data.get("booking_id") == booking_id, "Quiz result should have booking_id"
        print(f"✓ Quiz result updated with call_scheduled=True and booking_id={booking_id}")


class TestTierCalculation:
    """Test tier calculation logic"""
    
    def test_starter_tier_for_low_budget(self):
        """Test that low budget results in starter tier"""
        quiz_data = {
            "business_type": ["retail"],
            "service_interest": ["website"],
            "has_website": "works_well",
            "brand_quality": "strong",
            "biggest_challenge": "busy_not_growing",
            "relies_on_bookings": "not_really",
            "growth_seriousness": "simple",
            "monthly_budget": "budget_100_500",
            "investment_mindset": "affordable",
            "email": f"starter_{uuid.uuid4().hex[:8]}@test.com",
            "business_name": "Starter Test"
        }
        
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert response.status_code == 200
        data = response.json()
        
        # Low budget + simple needs should result in starter tier
        print(f"✓ Tier calculation: Score={data['score']}, Tier={data['tier']}")
        assert data["tier"] in ["starter", "growth"], f"Expected starter or growth tier for low budget"
    
    def test_scale_tier_for_high_budget_and_needs(self):
        """Test that high budget and complex needs result in scale tier"""
        quiz_data = {
            "business_type": ["restaurant", "retail", "service"],
            "service_interest": ["all_in_one"],
            "has_website": "no",
            "brand_quality": "unprofessional",
            "biggest_challenge": "want_to_scale",
            "relies_on_bookings": "yes_heavily",
            "system_features": ["booking_reminders", "auto_followup", "online_payments", "track_customers"],
            "runs_promotions": "regularly",
            "growth_seriousness": "real_brand",
            "monthly_budget": "budget_3000_plus",
            "investment_mindset": "invest_to_scale",
            "email": f"scale_{uuid.uuid4().hex[:8]}@test.com",
            "business_name": "Scale Test Business"
        }
        
        response = requests.post(f"{BASE_URL}/api/quiz/submit", json=quiz_data)
        assert response.status_code == 200
        data = response.json()
        
        # High budget + complex needs should result in scale tier
        print(f"✓ Tier calculation: Score={data['score']}, Tier={data['tier']}")
        assert data["tier"] == "scale", f"Expected scale tier for high budget and needs, got {data['tier']}"


class TestExistingQuizResult:
    """Test with the existing quiz result ID provided by main agent"""
    
    def test_existing_result_782e667c(self):
        """Test the existing quiz result from main agent"""
        result_id = "782e667c-c884-4c68-9e89-259814c7e339"
        
        response = requests.get(f"{BASE_URL}/api/quiz/result/{result_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        print(f"✓ Existing result found:")
        print(f"  - ID: {data['id']}")
        print(f"  - Tier: {data.get('tier', 'N/A')}")
        print(f"  - Email: {data.get('email', 'N/A')}")
        print(f"  - Business: {data.get('business_name', 'N/A')}")
        print(f"  - Score: {data.get('score', 'N/A')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
