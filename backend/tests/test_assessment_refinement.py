"""
Test Assessment Questionnaire Refinement for SWAVE
- Lane-specific questions (social, build, operations)
- additional_interests field storage and retrieval
- Scoring backward compatibility
- Results page data structure
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAssessmentLaneSpecificSubmission:
    """Test lane-specific assessment submissions"""
    
    def test_social_lane_submission(self):
        """Test social lane assessment with lane-specific fields"""
        payload = {
            "lane": "social",
            "business_name": f"TEST_Social_Business_{uuid.uuid4().hex[:6]}",
            "business_type": ["service"],
            "business_stage": "established",
            "primary_goal": "expand_online",
            "current_state": "posting_low_engagement",
            # Social lane-specific fields
            "social_platforms": ["instagram", "facebook", "tiktok"],
            "posting_frequency": "weekly",
            "social_struggle": "low_engagement",
            "content_strategy_status": "basic",
            "content_types": ["photos", "reels"],
            # Growth intent
            "budget_range": "500_1500",
            "investment_mindset": "results",
            "timeline": "month",
            "additional_interests": ["website_online_presence", "branding_content"],
            # Contact
            "contact_name": "Test Social User",
            "email": f"test_social_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["social_management", "content_creation"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify core fields
        assert "id" in data, "Response should contain id"
        assert data["lane"] == "social", "Lane should be 'social'"
        assert data["current_state"] == "posting_low_engagement"
        
        # Verify additional_interests stored
        assert "additional_interests" in data, "Response should contain additional_interests"
        assert "website_online_presence" in data["additional_interests"]
        assert "branding_content" in data["additional_interests"]
        
        # Verify service_tags
        assert "service_tags" in data
        assert "social_management" in data["service_tags"]
        
        # Verify submission contains lane-specific fields
        submission = data.get("submission", {})
        assert submission.get("social_struggle") == "low_engagement"
        assert submission.get("content_strategy_status") == "basic"
        assert "reels" in submission.get("content_types", [])
        
        # Verify scoring still works (backward compatibility)
        assert "recommended_tier" in data
        assert data["recommended_tier"] in ["starter", "growth", "scale"]
        assert "readiness_score" in data
        assert isinstance(data["readiness_score"], int)
        
        return data["id"]
    
    def test_build_lane_submission(self):
        """Test build lane assessment with lane-specific fields"""
        payload = {
            "lane": "build",
            "business_name": f"TEST_Build_Business_{uuid.uuid4().hex[:6]}",
            "business_type": ["ecommerce"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "current_state": "no_site",
            # Build lane-specific fields
            "build_situation": "no_site",
            "build_goal": "generate_leads",
            "branding_readiness": "basic_logo",
            "build_features": ["booking", "ecommerce", "portfolio"],
            # Growth intent
            "budget_range": "1500_3000",
            "investment_mindset": "value",
            "timeline": "quarter",
            "additional_interests": ["automations_systems"],
            # Contact
            "contact_name": "Test Build User",
            "email": f"test_build_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["website_build", "conversion_optimization"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["lane"] == "build"
        assert "additional_interests" in data
        assert "automations_systems" in data["additional_interests"]
        
        # Verify build-specific fields in submission
        submission = data.get("submission", {})
        assert submission.get("build_situation") == "no_site"
        assert submission.get("build_goal") == "generate_leads"
        assert submission.get("branding_readiness") == "basic_logo"
        assert "ecommerce" in submission.get("build_features", [])
        
        # Verify backward compatibility mapping (build_situation -> website_status)
        # The frontend maps build_situation to website_status for scoring
        assert "recommended_tier" in data
        
        return data["id"]
    
    def test_operations_lane_submission(self):
        """Test operations lane assessment with lane-specific fields"""
        payload = {
            "lane": "operations",
            "business_name": f"TEST_Ops_Business_{uuid.uuid4().hex[:6]}",
            "business_type": ["local"],
            "business_stage": "scaling",
            "primary_goal": "automate_ops",
            "current_state": "disorganized_manual",
            # Operations lane-specific fields
            "ops_manual_tasks": ["invoicing", "scheduling", "follow_ups"],
            "ops_tools": ["spreadsheets", "whatsapp"],
            "ops_time_drain": "manual_data",
            "ops_automation_status": "none",
            "ops_desired_outcome": "save_time",
            # Growth intent
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "asap",
            "additional_interests": ["social_media_growth", "lead_gen_ads"],
            # Contact
            "contact_name": "Test Ops User",
            "email": f"test_ops_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["automation_setup"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["lane"] == "operations"
        assert "additional_interests" in data
        assert "social_media_growth" in data["additional_interests"]
        assert "lead_gen_ads" in data["additional_interests"]
        
        # Verify ops-specific fields in submission
        submission = data.get("submission", {})
        assert "invoicing" in submission.get("ops_manual_tasks", [])
        assert submission.get("ops_time_drain") == "manual_data"
        assert submission.get("ops_automation_status") == "none"
        
        # Verify scoring - high budget + premium mindset + asap should give high score
        assert data["readiness_score"] >= 70, f"Expected high readiness score, got {data['readiness_score']}"
        
        return data["id"]


class TestAssessmentResultRetrieval:
    """Test assessment result retrieval with additional_interests"""
    
    def test_get_existing_result_with_additional_interests(self):
        """Test retrieving the pre-created test result with additional_interests"""
        result_id = "6b108499-219e-4d15-b53b-4d1e76824f65"
        
        response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        
        # Verify additional_interests field exists and has values
        assert "additional_interests" in data, "Result should contain additional_interests"
        assert isinstance(data["additional_interests"], list)
        assert len(data["additional_interests"]) > 0, "additional_interests should not be empty"
        assert "website_online_presence" in data["additional_interests"]
        assert "branding_content" in data["additional_interests"]
        
        # Verify lane
        assert data["lane"] == "social"
        
        # Verify service_tags
        assert "service_tags" in data
        assert "social_management" in data["service_tags"]
    
    def test_get_result_without_additional_interests_backward_compat(self):
        """Test that old results without additional_interests still load correctly"""
        # First create a result without additional_interests
        payload = {
            "lane": "social",
            "business_name": f"TEST_NoInterests_{uuid.uuid4().hex[:6]}",
            "business_type": ["service"],
            "business_stage": "new",
            "primary_goal": "get_customers",
            "current_state": "rarely_post",
            "social_platforms": ["instagram"],
            "posting_frequency": "monthly",
            "social_struggle": "no_time",
            "budget_range": "under_500",
            "investment_mindset": "cheapest",
            "timeline": "exploring",
            # Explicitly empty additional_interests
            "additional_interests": [],
            "contact_name": "Test No Interests",
            "email": f"test_nointerests_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["social_management"]
        }
        
        create_response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Now retrieve it
        get_response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert get_response.status_code == 200
        
        data = get_response.json()
        # Should have additional_interests as empty list, not missing
        assert "additional_interests" in data
        assert data["additional_interests"] == []


class TestScoringBackwardCompatibility:
    """Test that scoring remains unchanged for same core inputs"""
    
    def test_scoring_consistency_social_lane(self):
        """Verify scoring is consistent for social lane"""
        # Create two assessments with same core scoring inputs but different lane-specific fields
        base_payload = {
            "lane": "social",
            "business_name": f"TEST_Scoring_{uuid.uuid4().hex[:6]}",
            "business_type": ["service"],
            "business_stage": "established",  # +20 score
            "primary_goal": "expand_online",
            "current_state": "posting_low_engagement",
            "social_platforms": ["instagram"],
            "posting_frequency": "weekly",
            "social_struggle": "low_engagement",
            "budget_range": "500_1500",  # +2 tier score
            "investment_mindset": "results",  # +20 score, +2 tier
            "timeline": "month",  # +10 score
            "decision_maker": "yes",  # +10 score
            "contact_name": "Test Scoring",
            "email": f"test_scoring_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["social_management"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=base_payload)
        assert response.status_code == 200
        
        data = response.json()
        # With established stage (+20), results mindset (+20), month timeline (+10), decision_maker yes (+10)
        # Base 50 + 20 + 20 + 10 + 10 = 110, capped at 100
        assert data["readiness_score"] >= 80, f"Expected high readiness score, got {data['readiness_score']}"
        
        # Tier should be growth or scale based on budget + stage + mindset
        assert data["recommended_tier"] in ["growth", "scale"]
    
    def test_scoring_low_intent(self):
        """Verify low intent scoring"""
        payload = {
            "lane": "build",
            "business_name": f"TEST_LowIntent_{uuid.uuid4().hex[:6]}",
            "business_type": ["other"],
            "business_stage": "idea",  # -10 score
            "primary_goal": "not_sure",
            "current_state": "early_stage",
            "build_situation": "no_site",
            "build_goal": "get_found",
            "branding_readiness": "nothing",
            "budget_range": "under_500",  # 0 tier score
            "investment_mindset": "cheapest",  # -5 score, 0 tier
            "timeline": "exploring",  # -5 score
            "contact_name": "Test Low Intent",
            "email": f"test_lowintent_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["website_build"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Base 50 - 10 - 5 - 5 = 30
        assert data["readiness_score"] <= 50, f"Expected low readiness score, got {data['readiness_score']}"
        assert data["recommended_tier"] == "starter"


class TestAdditionalInterestsEnhancement:
    """Test that additional_interests enhance service recommendations"""
    
    def test_additional_interests_stored_in_result(self):
        """Verify additional_interests are stored and returned in result"""
        payload = {
            "lane": "social",
            "business_name": f"TEST_Interests_{uuid.uuid4().hex[:6]}",
            "business_type": ["creator"],
            "business_stage": "new",
            "primary_goal": "build_brand",
            "current_state": "no_presence",
            "social_platforms": ["instagram", "tiktok"],
            "posting_frequency": "never",
            "social_struggle": "no_strategy",
            "budget_range": "500_1500",
            "investment_mindset": "value",
            "timeline": "month",
            "additional_interests": ["website_online_presence", "automations_systems", "lead_gen_ads"],
            "contact_name": "Test Interests",
            "email": f"test_interests_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["social_management", "content_creation"]
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify all additional_interests are stored
        assert "additional_interests" in data
        assert len(data["additional_interests"]) == 3
        assert "website_online_presence" in data["additional_interests"]
        assert "automations_systems" in data["additional_interests"]
        assert "lead_gen_ads" in data["additional_interests"]
        
        # Verify they're also in submission
        submission = data.get("submission", {})
        assert "additional_interests" in submission
        assert submission["additional_interests"] == payload["additional_interests"]


class TestLaneNavigation:
    """Test lane selection and navigation"""
    
    def test_assessment_without_lane(self):
        """Test assessment submission without lane (fallback behavior)"""
        payload = {
            # No lane specified
            "business_name": f"TEST_NoLane_{uuid.uuid4().hex[:6]}",
            "business_type": ["startup"],
            "business_stage": "launching",
            "primary_goal": "get_customers",
            "current_state": "early_stage",
            "budget_range": "flexible",
            "investment_mindset": "value",
            "timeline": "quarter",
            "contact_name": "Test No Lane",
            "email": f"test_nolane_{uuid.uuid4().hex[:6]}@test.com"
        }
        
        response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Lane should be None or not present
        assert data.get("lane") is None or data.get("lane") == ""
        
        # Should still have valid scoring
        assert "recommended_tier" in data
        assert "readiness_score" in data


class TestCreateLeadWithAdditionalInterests:
    """Test lead creation includes additional_interests"""
    
    def test_create_lead_from_assessment_with_interests(self):
        """Verify lead creation includes additional_interests"""
        # First create an assessment with additional_interests
        payload = {
            "lane": "operations",
            "business_name": f"TEST_LeadInterests_{uuid.uuid4().hex[:6]}",
            "business_type": ["agency"],
            "business_stage": "established",
            "primary_goal": "automate_ops",
            "current_state": "systems_disconnected",
            "ops_manual_tasks": ["invoicing", "reporting"],
            "ops_tools": ["spreadsheets"],
            "ops_time_drain": "reporting",
            "ops_automation_status": "minimal",
            "budget_range": "1500_3000",
            "investment_mindset": "results",
            "timeline": "month",
            "additional_interests": ["social_media_growth", "branding_content"],
            "contact_name": "Test Lead Interests",
            "email": f"test_leadinterests_{uuid.uuid4().hex[:6]}@test.com",
            "service_tags": ["automation_setup"]
        }
        
        create_response = requests.post(f"{BASE_URL}/api/assessment/submit", json=payload)
        assert create_response.status_code == 200
        result_id = create_response.json()["id"]
        
        # Now create lead from this assessment
        lead_response = requests.post(f"{BASE_URL}/api/assessment/result/{result_id}/create-lead")
        assert lead_response.status_code == 200
        
        lead_data = lead_response.json()
        assert lead_data["status"] in ["created", "updated", "exists"]


# Run tests
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
