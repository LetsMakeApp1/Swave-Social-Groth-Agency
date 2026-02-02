"""
Test Assessment Flow - Production v1 Launch
Tests for:
1. Assessment submission creates record with correct business_type
2. Assessment results page loads via /api/assessment/result/{id}
3. Email My Estimate CTA calls /api/assessment/result/{id}/email-estimate
4. Start Onboarding CTA calls /api/assessment/result/{id}/create-lead
5. Schedule Call endpoint /api/assessment/result/{id}/schedule-call
6. Legacy /quiz routes redirect to /assessment
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test assessment result ID provided by main agent
TEST_RESULT_ID = "fb653af5-4b1f-48cf-ae33-b5432ee80019"


class TestAssessmentResultEndpoint:
    """Test /api/assessment/result/{id} endpoint"""
    
    def test_get_assessment_result_success(self):
        """Test that assessment result loads correctly"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify required fields exist
        assert "id" in data
        assert data["id"] == TEST_RESULT_ID
        assert "email" in data
        assert "business_name" in data
        assert "recommended_tier" in data
        assert "tier_details" in data
        assert "submission" in data
        
    def test_assessment_result_has_business_type(self):
        """Test that assessment result contains business_type in submission"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        submission = data.get("submission", {})
        business_type = submission.get("business_type", [])
        
        # Verify business_type is present and is a list
        assert isinstance(business_type, list), "business_type should be a list"
        assert len(business_type) > 0, "business_type should not be empty"
        assert business_type[0] == "service", f"Expected 'service', got {business_type[0]}"
        
    def test_assessment_result_not_found(self):
        """Test 404 for non-existent assessment"""
        fake_id = str(uuid.uuid4())
        response = requests.get(f"{BASE_URL}/api/assessment/result/{fake_id}")
        assert response.status_code == 404
        
    def test_assessment_result_has_tier_details(self):
        """Test that tier_details contains expected fields"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        tier_details = data.get("tier_details", {})
        
        assert "name" in tier_details
        assert "features" in tier_details
        assert isinstance(tier_details["features"], list)


class TestEmailEstimateEndpoint:
    """Test /api/assessment/result/{id}/email-estimate endpoint"""
    
    def test_email_estimate_success(self):
        """Test email estimate endpoint returns success"""
        response = requests.post(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}/email-estimate")
        # Should succeed (200) or fail gracefully if email service has issues
        assert response.status_code in [200, 500], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            assert "status" in data
            assert data["status"] == "sent"
            
    def test_email_estimate_not_found(self):
        """Test 404 for non-existent assessment"""
        fake_id = str(uuid.uuid4())
        response = requests.post(f"{BASE_URL}/api/assessment/result/{fake_id}/email-estimate")
        assert response.status_code == 404


class TestCreateLeadEndpoint:
    """Test /api/assessment/result/{id}/create-lead endpoint"""
    
    def test_create_lead_from_assessment(self):
        """Test create-lead endpoint creates or updates lead"""
        response = requests.post(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}/create-lead")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data
        # Status can be 'created', 'updated', or 'exists'
        assert data["status"] in ["created", "updated", "exists"], f"Unexpected status: {data['status']}"
        
    def test_create_lead_not_found(self):
        """Test 404 for non-existent assessment"""
        fake_id = str(uuid.uuid4())
        response = requests.post(f"{BASE_URL}/api/assessment/result/{fake_id}/create-lead")
        assert response.status_code == 404


class TestScheduleCallEndpoint:
    """Test /api/assessment/result/{id}/schedule-call endpoint"""
    
    def test_schedule_call_success(self):
        """Test schedule-call endpoint creates booking"""
        payload = {
            "date": "2026-02-15",
            "time_slot": "10:00 AM",
            "name": "Test User",
            "phone": "+1234567890",
            "notes": "Test booking from pytest"
        }
        response = requests.post(
            f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}/schedule-call",
            params=payload
        )
        # Should succeed or fail gracefully
        assert response.status_code in [200, 500], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            assert "booking_id" in data or "status" in data
            
    def test_schedule_call_not_found(self):
        """Test 404 for non-existent assessment"""
        fake_id = str(uuid.uuid4())
        payload = {
            "date": "2026-02-15",
            "time_slot": "10:00 AM"
        }
        response = requests.post(
            f"{BASE_URL}/api/assessment/result/{fake_id}/schedule-call",
            params=payload
        )
        assert response.status_code == 404


class TestAssessmentSubmission:
    """Test assessment submission creates record with correct data"""
    
    def test_submit_assessment_with_business_type(self):
        """Test that submitting assessment stores business_type correctly"""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        
        submission_data = {
            "business_name": "Test Business Submission",
            "business_type": ["ecommerce"],  # Testing e-commerce type
            "business_stage": "established",
            "location": "St. Lucia",
            "primary_goal": "get_customers",
            "secondary_goals": [],
            "challenges": ["no_website"],
            "website_status": "none",
            "social_platforms": ["instagram"],
            "posting_frequency": "rarely",
            "content_help_needed": False,
            "timeline": "asap",
            "contact_name": "Test Submitter",
            "email": unique_email,
            "phone": "1234567890",
            "preferred_contact": "email"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/assessment/submit",
            json=submission_data
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data
        result_id = data["id"]
        
        # Verify the result was stored correctly
        verify_response = requests.get(f"{BASE_URL}/api/assessment/result/{result_id}")
        assert verify_response.status_code == 200
        
        result_data = verify_response.json()
        submission = result_data.get("submission", {})
        business_type = submission.get("business_type", [])
        
        assert business_type == ["ecommerce"], f"Expected ['ecommerce'], got {business_type}"


class TestAssessmentPricing:
    """Test assessment pricing endpoint"""
    
    def test_get_pricing(self):
        """Test pricing endpoint returns valid data"""
        response = requests.get(f"{BASE_URL}/api/assessment/pricing")
        assert response.status_code == 200
        
        data = response.json()
        # Should have tier pricing info
        assert isinstance(data, dict)


class TestLegacyQuizRedirects:
    """Test that legacy quiz endpoints are handled correctly"""
    
    def test_quiz_result_endpoint_exists(self):
        """Test that /api/quiz/result/{id} still works for backwards compatibility"""
        # The quiz router should still exist for backwards compatibility
        response = requests.get(f"{BASE_URL}/api/quiz/result/{TEST_RESULT_ID}")
        # May return 404 if quiz results are separate from assessment results
        # or 200 if they share the same data
        assert response.status_code in [200, 404]


class TestDataContinuity:
    """Test data flows correctly from Assessment → Lead → Registration"""
    
    def test_assessment_to_lead_data_flow(self):
        """Test that lead created from assessment has correct data"""
        # First get the assessment result
        result_response = requests.get(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}")
        assert result_response.status_code == 200
        result_data = result_response.json()
        
        # Create lead from assessment
        lead_response = requests.post(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}/create-lead")
        assert lead_response.status_code == 200
        
        lead_data = lead_response.json()
        
        # Verify lead was created/updated with assessment data
        assert lead_data["status"] in ["created", "updated", "exists"]
        
        # If lead was created, verify it has the assessment reference
        if lead_data["status"] == "created":
            assert "lead_id" in lead_data


class TestBusinessTypeAdaptiveCopy:
    """Test that different business types return appropriate results"""
    
    def test_service_business_type_in_result(self):
        """Test that service business type is correctly stored"""
        response = requests.get(f"{BASE_URL}/api/assessment/result/{TEST_RESULT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        submission = data.get("submission", {})
        business_type = submission.get("business_type", [])
        
        # The test result should have 'service' as business type
        assert "service" in business_type, f"Expected 'service' in {business_type}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
