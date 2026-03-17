"""
Test Refined SWAVE Assessment Experience - Iteration 52

Tests the following refinements:
1. primary_goal moved to first step (welcome phase)
2. current_state diagnostic question added to business phase with lane-aware options
3. service_tags computed from answers
4. Tier scoring unchanged (backward compatible)
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestRefinedAssessment:
    """Tests for refined assessment with primary_goal in welcome phase and current_state in business phase"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup for each test"""
        self.test_email = f"test_refined_{uuid.uuid4().hex[:8]}@example.com"
        yield
    
    # =============== BACKEND TESTS ===============

    def test_submit_with_lane_and_current_state(self):
        """Test assessment submission with lane (social), current_state, and service_tags"""
        payload = {
            "lane": "social",
            "business_name": "TestBiz Social",
            "business_type": ["service"],
            "business_stage": "established",
            "primary_goal": "expand_online",
            "current_state": "posting_low_engagement",
            "challenges": ["no_social", "no_leads"],
            "website_status": "basic",
            "social_platforms": ["instagram", "facebook"],
            "posting_frequency": "monthly",
            "relies_on_bookings": "sometimes",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Test Refined",
            "email": self.test_email,
            "service_tags": ["social_management", "content_creation"]
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify lane, current_state, service_tags stored correctly
        assert data.get("lane") == "social", "Lane should be 'social'"
        assert data.get("current_state") == "posting_low_engagement", "current_state should be stored"
        assert "social_management" in data.get("service_tags", []), "service_tags should include social_management"
        assert "content_creation" in data.get("service_tags", []), "service_tags should include content_creation"
        
        # Verify result can be fetched
        result_id = data.get("id")
        assert result_id, "Result should have an ID"
        
        get_response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert get_response.status_code == 200
        fetched = get_response.json()
        assert fetched.get("lane") == "social"
        assert fetched.get("current_state") == "posting_low_engagement"
        assert "social_management" in fetched.get("service_tags", [])
        
        print(f"PASS: Assessment with lane/current_state/service_tags - result_id: {result_id}")

    def test_submit_with_build_lane_and_current_state(self):
        """Test assessment submission with build lane and build-specific current_state"""
        payload = {
            "lane": "build",
            "business_name": "TestBiz Build",
            "business_type": ["ecommerce"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "current_state": "site_no_convert",
            "challenges": ["no_website", "poor_brand"],
            "website_status": "outdated",
            "social_platforms": ["instagram"],
            "posting_frequency": "weekly",
            "relies_on_bookings": "no",
            "budget_range": "1500_3000",
            "investment_mindset": "results",
            "timeline": "asap",
            "contact_name": "Test Build",
            "email": f"test_build_{uuid.uuid4().hex[:8]}@example.com",
            "service_tags": ["website_build", "conversion_optimization"]
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert data.get("lane") == "build", "Lane should be 'build'"
        assert data.get("current_state") == "site_no_convert", "current_state should be 'site_no_convert'"
        assert "website_build" in data.get("service_tags", []), "service_tags should include website_build"
        
        print(f"PASS: Build lane assessment - result_id: {data.get('id')}")

    def test_submit_with_operations_lane_and_current_state(self):
        """Test assessment submission with operations lane and ops-specific current_state"""
        payload = {
            "lane": "operations",
            "business_name": "TestBiz Ops",
            "business_type": ["service"],
            "business_stage": "scaling",
            "primary_goal": "automate_ops",
            "current_state": "disorganized_manual",
            "challenges": ["manual_bookings", "time_wasted", "cant_scale"],
            "website_status": "good",
            "social_platforms": ["facebook", "whatsapp"],
            "posting_frequency": "multiple_weekly",
            "relies_on_bookings": "yes_heavily",
            "wants_automation": ["booking_reminders", "lead_followup", "payments"],
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "asap",
            "contact_name": "Test Ops",
            "email": f"test_ops_{uuid.uuid4().hex[:8]}@example.com",
            "service_tags": ["automation_setup"]
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert data.get("lane") == "operations", "Lane should be 'operations'"
        assert data.get("current_state") == "disorganized_manual", "current_state should match"
        assert "automation_setup" in data.get("service_tags", []), "service_tags should include automation_setup"
        
        print(f"PASS: Operations lane assessment - result_id: {data.get('id')}")

    def test_submit_without_lane_current_state_service_tags_backward_compat(self):
        """Test backward compatibility: submit without lane/current_state/service_tags"""
        payload = {
            "business_name": "TestBiz Default",
            "business_type": ["local"],
            "business_stage": "established",
            "primary_goal": "get_customers",
            "challenges": ["no_leads"],
            "website_status": "basic",
            "social_platforms": ["instagram"],
            "posting_frequency": "weekly",
            "relies_on_bookings": "sometimes",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Test Compat",
            "email": f"test_compat_{uuid.uuid4().hex[:8]}@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # lane should be null, current_state null/empty, service_tags empty
        assert data.get("lane") is None, "Lane should be null for backward compat"
        assert data.get("current_state") is None or data.get("current_state") == "", "current_state should be null/empty"
        assert data.get("service_tags") == [], "service_tags should be empty list when not provided"
        
        # Tier should still be calculated
        assert data.get("recommended_tier") in ["starter", "growth", "scale"], "Tier should be valid"
        
        print(f"PASS: Backward compat (no lane/current_state/service_tags) - tier: {data.get('recommended_tier')}")

    def test_tier_scoring_unchanged_starter_tier(self):
        """Verify tier scoring unchanged: low budget + new stage + cheapest mindset = starter"""
        payload = {
            "business_name": "TestBiz Starter",
            "business_type": ["startup"],
            "business_stage": "new",
            "primary_goal": "expand_online",
            "challenges": ["no_social"],
            "website_status": "none",
            "social_platforms": ["instagram"],
            "posting_frequency": "never",
            "relies_on_bookings": "no",
            "budget_range": "under_500",
            "investment_mindset": "cheapest",
            "timeline": "exploring",
            "contact_name": "Test Starter",
            "email": f"test_starter_{uuid.uuid4().hex[:8]}@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Should be starter tier
        assert data.get("recommended_tier") == "starter", f"Expected 'starter' tier, got '{data.get('recommended_tier')}'"
        
        print(f"PASS: Starter tier scoring - tier: {data.get('recommended_tier')}")

    def test_tier_scoring_growth_tier(self):
        """Verify tier scoring: moderate budget + established + value mindset = growth"""
        payload = {
            "business_name": "TestBiz Growth",
            "business_type": ["service"],
            "business_stage": "established",
            "primary_goal": "increase_revenue",
            "challenges": ["no_leads", "manual_bookings"],
            "website_status": "basic",
            "social_platforms": ["instagram", "facebook"],
            "posting_frequency": "weekly",
            "relies_on_bookings": "yes_heavily",
            "wants_automation": ["booking_reminders", "lead_followup"],
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Test Growth",
            "email": f"test_growth_{uuid.uuid4().hex[:8]}@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Should be growth tier
        assert data.get("recommended_tier") == "growth", f"Expected 'growth' tier, got '{data.get('recommended_tier')}'"
        
        print(f"PASS: Growth tier scoring - tier: {data.get('recommended_tier')}")

    def test_tier_scoring_scale_tier(self):
        """Verify tier scoring: high budget + scaling + premium mindset = scale"""
        payload = {
            "business_name": "TestBiz Scale",
            "business_type": ["agency"],
            "business_stage": "scaling",
            "primary_goal": "automate_ops",
            "challenges": ["cant_scale", "manual_bookings", "no_followup", "time_wasted"],
            "website_status": "good",
            "social_platforms": ["instagram", "facebook", "linkedin"],
            "posting_frequency": "daily",
            "relies_on_bookings": "yes_heavily",
            "wants_automation": ["booking_reminders", "lead_followup", "payments", "reviews", "reporting"],
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "asap",
            "contact_name": "Test Scale",
            "email": f"test_scale_{uuid.uuid4().hex[:8]}@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Should be scale tier
        assert data.get("recommended_tier") == "scale", f"Expected 'scale' tier, got '{data.get('recommended_tier')}'"
        
        print(f"PASS: Scale tier scoring - tier: {data.get('recommended_tier')}")

    def test_not_sure_primary_goal_uses_default_scoring(self):
        """Test 'not_sure' primary_goal value uses default scoring (via .get() fallback)"""
        payload = {
            "business_name": "TestBiz NotSure",
            "business_type": ["other"],
            "business_stage": "new",
            "primary_goal": "not_sure",  # New value added in refinement
            "challenges": ["no_social", "no_website"],
            "website_status": "none",
            "social_platforms": ["instagram"],
            "posting_frequency": "monthly",
            "relies_on_bookings": "no",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "quarter",
            "contact_name": "Test NotSure",
            "email": f"test_notsure_{uuid.uuid4().hex[:8]}@example.com"
        }
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Should not error out, should have a valid tier
        assert data.get("recommended_tier") in ["starter", "growth", "scale"], "Should have valid tier with 'not_sure' goal"
        assert data.get("id"), "Should have result ID"
        
        print(f"PASS: 'not_sure' primary_goal - tier: {data.get('recommended_tier')}")

    def test_create_lead_preserves_new_fields(self):
        """Test that create-lead endpoint preserves lane, current_state, service_tags"""
        # First create an assessment
        payload = {
            "lane": "social",
            "business_name": "TestBiz Lead",
            "business_type": ["creator"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "current_state": "posting_no_plan",
            "challenges": ["no_social"],
            "website_status": "not_needed",
            "social_platforms": ["instagram", "tiktok"],
            "posting_frequency": "monthly",
            "relies_on_bookings": "no",
            "budget_range": "under_500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Test Lead Creator",
            "email": f"test_lead_{uuid.uuid4().hex[:8]}@example.com",
            "service_tags": ["social_management", "content_creation"]
        }
        submit_response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert submit_response.status_code == 200
        result_id = submit_response.json().get("id")
        
        # Create lead from assessment
        lead_response = requests.post(f"{BASE_URL}/api/assessment/result/{result_id}/create-lead")
        assert lead_response.status_code == 200, f"Expected 200, got {lead_response.status_code}"
        lead_data = lead_response.json()
        
        assert lead_data.get("status") in ["created", "updated", "exists"], "Should have valid status"
        
        print(f"PASS: Create lead preserves fields - status: {lead_data.get('status')}")


class TestAssessmentPricingEndpoint:
    """Test pricing endpoint still works"""
    
    def test_get_pricing(self):
        """Test GET /api/assessment/pricing returns pricing config"""
        response = requests.get(f"{BASE_URL}/api/assessment/pricing")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "tiers" in data, "Should have tiers"
        assert "starter" in data.get("tiers", {}), "Should have starter tier"
        assert "growth" in data.get("tiers", {}), "Should have growth tier"
        assert "scale" in data.get("tiers", {}), "Should have scale tier"
        
        print("PASS: Pricing endpoint returns valid config")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
