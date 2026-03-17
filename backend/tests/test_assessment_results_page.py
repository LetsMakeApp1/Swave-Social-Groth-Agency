# Test Assessment Results Page - Rate Card Integration and Content Generation
# Tests the new Assessment Results page structure with sections:
# 1. Current Situation, 2. Holding Back, 3. Do Next, 4. Services (with pricing), 5. Outcomes, 6. Next Steps

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAssessmentResultsData:
    """Tests for assessment result endpoints that power the results page"""
    
    # Test assessment IDs from seed data
    SOCIAL_LANE_ID = "1401f9a1-4bba-4bb2-b246-c30a1a24c0d7"
    BUILD_LANE_ID = "70f6c5d0-2bfd-441b-9f4d-8cd4a1cc06fb"
    
    def test_rate_card_returns_services(self):
        """Rate card API returns services array for frontend pricing display"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        data = response.json()
        
        # Must have services array
        assert "services" in data
        assert isinstance(data["services"], list)
        assert len(data["services"]) > 0
        
        # Each service must have required fields for pricing display
        for service in data["services"][:5]:  # Check first 5
            assert "id" in service
            assert "name" in service
            assert "setup_cost" in service or service.get("setup_cost") == 0
            assert "monthly_cost" in service or service.get("monthly_cost") == 0
            
    def test_rate_card_contains_expected_services(self):
        """Rate card has services needed by assessment results page"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        data = response.json()
        
        service_ids = [s["id"] for s in data["services"]]
        
        # These services map from service_tags in TAG_TO_RATE_CARD
        expected_services = [
            "social_management",
            "content_creation", 
            "website_rapid",
            "website_growth",
            "brand_logo",
            "brand_full"
        ]
        
        for expected in expected_services:
            assert expected in service_ids, f"Missing service: {expected}"
    
    def test_social_lane_assessment_result_structure(self):
        """Social lane assessment has all fields needed for results page"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{self.SOCIAL_LANE_ID}")
        assert response.status_code == 200
        data = response.json()
        
        # Required fields for Section 1: Current Situation
        assert "business_name" in data
        assert "contact_name" in data
        assert "lane" in data
        assert data["lane"] == "social"
        
        # Required for personalized text generation
        assert "current_state" in data
        assert "submission" in data
        assert "primary_goal" in data["submission"]
        
        # Required for Section 2 & 3: Holding Back + Do Next
        assert "service_tags" in data
        assert isinstance(data["service_tags"], list)
        assert len(data["service_tags"]) > 0
        
        # Verify social-relevant tags
        social_tags = data["service_tags"]
        assert any(tag in social_tags for tag in ["social_management", "content_creation"])
        
    def test_build_lane_assessment_result_structure(self):
        """Build lane assessment has different content than social lane"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{self.BUILD_LANE_ID}")
        assert response.status_code == 200
        data = response.json()
        
        assert data["lane"] == "build"
        assert "service_tags" in data
        
        # Build lane should have website/brand tags
        build_tags = data["service_tags"]
        assert any(tag in build_tags for tag in ["website_build", "brand_strategy", "conversion_optimization"])
        
    def test_high_intent_detection_social_lane(self):
        """Social lane test is high-intent: budget 500_1000, timeline this_month, decision_maker yes"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{self.SOCIAL_LANE_ID}")
        assert response.status_code == 200
        data = response.json()
        
        submission = data.get("submission", {})
        
        # High intent criteria
        budget = submission.get("budget_range")
        timeline = submission.get("timeline")
        decision_maker = submission.get("decision_maker")
        
        # Verify this is a high-intent user
        assert budget in ["500_1000", "1000_2500", "2500_plus"]
        assert timeline in ["asap", "this_month", "1_3_months"]
        assert decision_maker == "yes"
        
    def test_lower_intent_detection_build_lane(self):
        """Build lane test is lower-intent: budget 250_500, timeline 3_6_months"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{self.BUILD_LANE_ID}")
        assert response.status_code == 200
        data = response.json()
        
        submission = data.get("submission", {})
        
        budget = submission.get("budget_range")
        timeline = submission.get("timeline")
        
        # This should NOT be high-intent
        assert budget not in ["500_1000", "1000_2500", "2500_plus"]
        
    def test_assessment_result_not_found(self):
        """Non-existent assessment returns 404"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/invalid-uuid-12345")
        assert response.status_code == 404


class TestServiceTagMapping:
    """Tests that service_tags correctly map to rate card services"""
    
    def test_social_management_maps_to_rate_card(self):
        """social_management tag maps to social_management service"""
        # Get rate card
        rc_response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert rc_response.status_code == 200
        rate_card = rc_response.json()
        
        # Find social_management service
        social_service = next((s for s in rate_card["services"] if s["id"] == "social_management"), None)
        assert social_service is not None
        assert social_service["name"] == "Social Media Management"
        assert "monthly_cost" in social_service
        
    def test_website_build_maps_to_multiple_services(self):
        """website_build tag maps to website_rapid, website_growth, website_premium"""
        rc_response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert rc_response.status_code == 200
        rate_card = rc_response.json()
        
        service_ids = [s["id"] for s in rate_card["services"]]
        
        # TAG_TO_RATE_CARD['website_build'] = ['website_rapid', 'website_growth', 'website_premium']
        assert "website_rapid" in service_ids
        assert "website_growth" in service_ids
        assert "website_premium" in service_ids
        
    def test_brand_strategy_maps_to_brand_services(self):
        """brand_strategy tag maps to brand_logo, brand_full"""
        rc_response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert rc_response.status_code == 200
        rate_card = rc_response.json()
        
        service_ids = [s["id"] for s in rate_card["services"]]
        
        assert "brand_logo" in service_ids
        assert "brand_full" in service_ids


class TestLaneBadgeMapping:
    """Tests that lane values map to correct badge labels"""
    
    def test_social_lane_result(self):
        """Social lane exists in result"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/1401f9a1-4bba-4bb2-b246-c30a1a24c0d7")
        assert response.status_code == 200
        data = response.json()
        assert data["lane"] == "social"  # Maps to "Social Growth Focus"
        
    def test_build_lane_result(self):
        """Build lane exists in result"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/70f6c5d0-2bfd-441b-9f4d-8cd4a1cc06fb")
        assert response.status_code == 200
        data = response.json()
        assert data["lane"] == "build"  # Maps to "Digital Build Focus"


class TestCTAEndpoints:
    """Tests for CTA button endpoints called from Next Steps section"""
    
    SOCIAL_LANE_ID = "1401f9a1-4bba-4bb2-b246-c30a1a24c0d7"
    
    def test_create_lead_endpoint_exists(self):
        """POST /api/assessment/result/{id}/create-lead endpoint works"""
        response = requests.post(f"{BASE_URL}/api/assessment/result/{self.SOCIAL_LANE_ID}/create-lead")
        # Either creates new lead (201/200) or returns exists (200) or updated (200)
        assert response.status_code in [200, 201]
        data = response.json()
        assert "status" in data
        assert data["status"] in ["created", "exists", "updated"]
        
    def test_email_estimate_endpoint_exists(self):
        """POST /api/assessment/result/{id}/email-estimate endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/assessment/result/{self.SOCIAL_LANE_ID}/email-estimate")
        # May fail due to email config, but endpoint should exist
        assert response.status_code in [200, 500]  # 500 if RESEND not configured
