# Assessment API Tests - Growth Assessment & Recommendation Engine
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

class TestAssessmentAPI:
    """Tests for the Assessment API endpoints"""
    
    def test_get_pricing_config(self):
        """Test GET /api/assessment/pricing returns pricing configuration"""
        response = requests.get(f"{BASE_URL}/api/assessment/pricing")
        assert response.status_code == 200
        
        data = response.json()
        # Verify tiers exist
        assert "tiers" in data
        assert "starter" in data["tiers"]
        assert "growth" in data["tiers"]
        assert "scale" in data["tiers"]
        
        # Verify website packages exist
        assert "website_packages" in data
        assert "rapid_launch" in data["website_packages"]
        assert "growth_site" in data["website_packages"]
        assert "premium_platform" in data["website_packages"]
        
        # Verify app packages exist
        assert "app_packages" in data
        assert "app_lite" in data["app_packages"]
        assert "app_growth" in data["app_packages"]
        assert "app_premium" in data["app_packages"]
        
        print("✓ Pricing config returned with all tiers and packages")
    
    def test_submit_assessment_minimal(self):
        """Test POST /api/assessment/submit with minimal data"""
        payload = {
            "business_name": "Test Minimal Business",
            "business_type": ["hair_beauty"],
            "business_stage": "new",
            "primary_goal": "get_customers",
            "challenges": ["no_website"],
            "website_status": "none",
            "social_platforms": ["instagram"],
            "relies_on_bookings": "yes_heavily",
            "budget_range": "under_500",
            "investment_mindset": "cheapest",
            "timeline": "exploring",
            "contact_name": "Test User",
            "email": "test_minimal@example.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Verify response structure
        assert "id" in data
        assert "recommended_tier" in data
        assert "tier_details" in data
        assert "readiness_score" in data
        assert "setup_investment" in data
        assert "monthly_investment" in data
        assert "insights" in data
        
        # Verify tier is starter for low budget
        assert data["recommended_tier"] == "starter"
        
        print(f"✓ Assessment submitted, ID: {data['id']}, Tier: {data['recommended_tier']}")
        return data["id"]
    
    def test_submit_assessment_growth_tier(self):
        """Test POST /api/assessment/submit returns growth tier for mid-range budget"""
        payload = {
            "business_name": "Test Growth Business",
            "business_type": ["fitness_wellness"],
            "business_stage": "established",
            "primary_goal": "increase_revenue",
            "challenges": ["no_website", "manual_bookings", "no_followup"],
            "website_status": "outdated",
            "social_platforms": ["instagram", "facebook"],
            "posting_frequency": "monthly",
            "app_interest": "curious",
            "relies_on_bookings": "yes_heavily",
            "wants_automation": ["booking_reminders", "lead_followup"],
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "decision_maker": "yes",
            "contact_name": "Growth Test User",
            "email": "test_growth@example.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["recommended_tier"] == "growth"
        assert data["readiness_score"] >= 50
        
        # Verify website recommendation exists for outdated website
        assert data["website_recommendation"] is not None
        assert "package_name" in data["website_recommendation"]
        
        print(f"✓ Growth tier assessment, Score: {data['readiness_score']}, Website: {data['website_recommendation']['package_name']}")
        return data["id"]
    
    def test_submit_assessment_scale_tier(self):
        """Test POST /api/assessment/submit returns scale tier for high budget"""
        payload = {
            "business_name": "Test Scale Business",
            "business_type": ["professional_services", "creative_agency"],
            "business_stage": "scaling",
            "primary_goal": "automate_ops",
            "challenges": ["no_website", "manual_bookings", "no_followup", "cant_scale", "time_wasted"],
            "website_status": "none",
            "social_platforms": ["instagram", "facebook", "linkedin"],
            "posting_frequency": "weekly",
            "app_interest": "ready",
            "app_features": ["booking", "payments", "loyalty", "notifications"],
            "relies_on_bookings": "yes_heavily",
            "wants_automation": ["booking_reminders", "lead_followup", "payments", "reviews", "reporting"],
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "asap",
            "decision_maker": "yes",
            "contact_name": "Scale Test User",
            "email": "test_scale@example.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["recommended_tier"] == "scale"
        assert data["readiness_score"] >= 80
        
        # Verify app recommendation exists for ready interest
        assert data["app_recommendation"] is not None
        assert "package_name" in data["app_recommendation"]
        
        print(f"✓ Scale tier assessment, Score: {data['readiness_score']}, App: {data['app_recommendation']['package_name']}")
        return data["id"]
    
    def test_get_assessment_result(self):
        """Test GET /api/assessment/result/:id returns saved result"""
        # First submit an assessment
        payload = {
            "business_name": "Test Retrieve Business",
            "business_type": ["retail_ecommerce"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "challenges": ["poor_brand"],
            "website_status": "basic",
            "social_platforms": ["instagram"],
            "relies_on_bookings": "no",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "quarter",
            "contact_name": "Retrieve Test User",
            "email": "test_retrieve@example.com"
        }
        
        submit_response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert submit_response.status_code == 200
        result_id = submit_response.json()["id"]
        
        # Now retrieve it
        get_response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert get_response.status_code == 200
        
        data = get_response.json()
        assert data["id"] == result_id
        assert data["business_name"] == "Test Retrieve Business"
        assert data["contact_name"] == "Retrieve Test User"
        assert data["email"] == "test_retrieve@example.com"
        
        print(f"✓ Retrieved assessment result: {result_id}")
    
    def test_get_assessment_result_not_found(self):
        """Test GET /api/assessment/result/:id returns 404 for invalid ID"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/invalid-uuid-12345")
        assert response.status_code == 404
        
        print("✓ 404 returned for invalid assessment ID")
    
    def test_get_existing_assessment_result(self):
        """Test GET /api/assessment/result/:id for pre-existing result"""
        # Test with the ID provided in the task
        result_id = "8b2521b4-d433-4020-ab83-01f06c4a04a0"
        response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == result_id
        assert data["business_name"] == "Test Salon"
        assert data["recommended_tier"] == "growth"
        
        # Verify investment breakdown
        assert "investment_breakdown" in data
        assert "setup" in data["investment_breakdown"]
        assert "monthly" in data["investment_breakdown"]
        
        print(f"✓ Pre-existing assessment verified: {data['business_name']}, Tier: {data['recommended_tier']}")
    
    def test_assessment_investment_calculation(self):
        """Test that investment calculations are correct"""
        payload = {
            "business_name": "Investment Test Business",
            "business_type": ["hair_beauty"],
            "business_stage": "established",
            "primary_goal": "get_customers",
            "challenges": ["no_website"],
            "website_status": "none",  # Should trigger website recommendation
            "social_platforms": ["instagram"],
            "app_interest": "ready",  # Should trigger app recommendation
            "app_features": ["booking", "payments"],
            "relies_on_bookings": "yes_heavily",
            "budget_range": "1500_3000",
            "investment_mindset": "results",
            "timeline": "month",
            "contact_name": "Investment Test",
            "email": "test_investment@example.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify investment breakdown has items
        assert len(data["investment_breakdown"]["setup"]) > 0
        assert len(data["investment_breakdown"]["monthly"]) > 0
        
        # Verify totals are calculated
        assert data["setup_investment"]["min"] > 0
        assert data["setup_investment"]["max"] > data["setup_investment"]["min"]
        assert data["monthly_investment"]["min"] > 0
        
        print(f"✓ Investment calculated: Setup EC${data['setup_investment']['min']}-{data['setup_investment']['max']}, Monthly EC${data['monthly_investment']['min']}")
    
    def test_assessment_insights_generated(self):
        """Test that insights are generated based on assessment data"""
        payload = {
            "business_name": "Insights Test Business",
            "business_type": ["food_beverage"],
            "business_stage": "new",
            "primary_goal": "get_customers",
            "challenges": ["no_website", "no_leads", "manual_bookings"],
            "website_status": "none",
            "social_platforms": ["instagram"],
            "posting_frequency": "never",
            "relies_on_bookings": "yes_heavily",
            "current_booking_method": "phone_whatsapp",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "contact_name": "Insights Test",
            "email": "test_insights@example.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify insights are generated
        assert len(data["insights"]) > 0
        
        # Verify challenges are addressed
        assert len(data["challenges_addressed"]) > 0
        
        # Check for expected insight types
        insight_titles = [i["title"] for i in data["insights"]]
        assert any("Customer" in t or "Website" in t or "Social" in t for t in insight_titles)
        
        print(f"✓ Generated {len(data['insights'])} insights and {len(data['challenges_addressed'])} challenge solutions")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
