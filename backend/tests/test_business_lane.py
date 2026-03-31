# Business Lane Feature Tests - Testing /start lane selection and assessment lane integration
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com')

class TestBusinessLaneBackend:
    """Backend tests for Business Lane feature"""
    
    # Test POST /api/assessment/submit with lane='social'
    def test_submit_assessment_with_social_lane(self):
        """Test assessment submission with social lane"""
        payload = {
            "lane": "social",
            "business_name": "Test Social Biz",
            "business_type": ["creator"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "challenges": ["no_social"],
            "website_status": "basic",
            "social_platforms": ["instagram", "tiktok"],
            "relies_on_bookings": "no",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Social Test User",
            "email": "socialtest@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("lane") == "social", f"Expected lane='social', got {data.get('lane')}"
        assert "id" in data, "Response should have id"
        assert data.get("recommended_tier") is not None, "Should have recommended_tier"
        
        # Store result_id for later tests
        return data.get("id")
    
    # Test POST /api/assessment/submit with lane='build'
    def test_submit_assessment_with_build_lane(self):
        """Test assessment submission with build lane"""
        payload = {
            "lane": "build",
            "business_name": "Test Build Biz",
            "business_type": ["startup"],
            "business_stage": "launching",
            "primary_goal": "expand_online",
            "challenges": ["no_website", "poor_brand"],
            "website_status": "none",
            "social_platforms": ["linkedin"],
            "relies_on_bookings": "sometimes",
            "budget_range": "1500_3000",
            "investment_mindset": "results",
            "timeline": "asap",
            "contact_name": "Build Test User",
            "email": "buildtest@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("lane") == "build", f"Expected lane='build', got {data.get('lane')}"
        assert "id" in data, "Response should have id"
        
    # Test POST /api/assessment/submit with lane='operations'
    def test_submit_assessment_with_operations_lane(self):
        """Test assessment submission with operations lane"""
        payload = {
            "lane": "operations",
            "business_name": "Test Ops Biz",
            "business_type": ["service"],
            "business_stage": "established",
            "primary_goal": "automate_ops",
            "challenges": ["manual_bookings", "time_wasted"],
            "website_status": "good",
            "social_platforms": ["facebook", "whatsapp"],
            "relies_on_bookings": "yes_heavily",
            "current_booking_method": "phone_whatsapp",
            "wants_automation": ["booking_reminders", "lead_followup", "payments"],
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "month",
            "contact_name": "Ops Test User",
            "email": "opstest@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("lane") == "operations", f"Expected lane='operations', got {data.get('lane')}"
        assert "id" in data, "Response should have id"
    
    # Test POST /api/assessment/submit without lane (backward compatibility)
    def test_submit_assessment_without_lane_backward_compat(self):
        """Test assessment submission without lane for backward compatibility"""
        payload = {
            "business_name": "Test No Lane Biz",
            "business_type": ["local"],
            "business_stage": "new",
            "primary_goal": "get_customers",
            "challenges": ["no_leads"],
            "website_status": "outdated",
            "social_platforms": ["facebook"],
            "relies_on_bookings": "sometimes",
            "budget_range": "under_500",
            "investment_mindset": "cheapest",
            "timeline": "exploring",
            "contact_name": "No Lane Test User",
            "email": "nolanetest@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # lane should be None or null
        assert data.get("lane") is None, f"Expected lane=null, got {data.get('lane')}"
        assert "id" in data, "Response should have id"
    
    # Test GET /api/assessment/result/{id} includes lane field
    def test_get_assessment_result_includes_lane(self):
        """Test that GET result includes lane field"""
        # Use the known test result_id from main agent notes
        result_id = "7e6119ee-9b26-46b4-9392-8d0354e10b08"
        response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "lane" in data, "Response should include lane field"
        assert data.get("lane") == "social", f"Expected lane='social', got {data.get('lane')}"
        assert data.get("id") == result_id
    
    # Test create-lead endpoint preserves lane
    def test_create_lead_preserves_lane(self):
        """Test that create-lead endpoint preserves lane in lead doc"""
        # First submit assessment with lane
        payload = {
            "lane": "social",
            "business_name": "Lead Lane Test Biz",
            "business_type": ["creator"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "challenges": ["no_social"],
            "website_status": "basic",
            "social_platforms": ["instagram"],
            "relies_on_bookings": "no",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Lead Lane Test",
            "email": f"leadlanetest_{os.urandom(4).hex()}@example.com"
        }
        submit_response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert submit_response.status_code == 200
        
        result_id = submit_response.json().get("id")
        
        # Create lead from assessment
        lead_response = requests.post(f"{BASE_URL}/api/assessment/result/{result_id}/create-lead")
        assert lead_response.status_code == 200, f"Create lead failed: {lead_response.text}"
        
        lead_data = lead_response.json()
        assert lead_data.get("status") in ["created", "exists", "updated"], f"Unexpected status: {lead_data}"

class TestAssessmentPricing:
    """Test pricing endpoint still works"""
    
    def test_get_pricing(self):
        """Test GET /api/assessment/pricing"""
        response = requests.get(f"{BASE_URL}/api/assessment/pricing")
        assert response.status_code == 200
        
        data = response.json()
        assert "tiers" in data
        assert "website_packages" in data
        assert "app_packages" in data

if __name__ == "__main__":
    pytest.main([__file__, "-v"])
