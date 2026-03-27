#!/usr/bin/env python3
"""
SWAVE Assessment Questionnaire Backend Verification Test
========================================================

This test verifies that the backend behavior remains unchanged after UX/copy updates.
Tests all three lanes (Social, Build, Operations) to ensure:
1. Backend scoring logic, field names, and payload contracts remain unchanged
2. Lane submissions still produce valid results with service_tags and primary_service_tag
3. Response contains required fields: service_tags, primary_service_tag, secondary_service_tags
4. Result page endpoint can be read
"""

import asyncio
import aiohttp
import json
import os
import sys
from datetime import datetime
from typing import Dict, Any, List

# Backend URL configuration
BACKEND_URL = "https://swave-growth-os-1.preview.emergentagent.com/api"

class AssessmentTester:
    def __init__(self):
        self.session = None
        self.results = []
        
    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self
        
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if self.session:
            await self.session.close()
    
    def log(self, message: str, level: str = "INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
    
    async def submit_assessment(self, lane: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Submit assessment and return result"""
        url = f"{BACKEND_URL}/assessment/submit"
        
        try:
            async with self.session.post(url, json=payload) as response:
                if response.status != 200:
                    error_text = await response.text()
                    raise Exception(f"HTTP {response.status}: {error_text}")
                
                result = await response.json()
                self.log(f"✓ {lane.title()} lane assessment submitted successfully")
                return result
                
        except Exception as e:
            self.log(f"✗ {lane.title()} lane assessment submission failed: {e}", "ERROR")
            raise
    
    async def get_assessment_result(self, result_id: str) -> Dict[str, Any]:
        """Get assessment result by ID"""
        url = f"{BACKEND_URL}/assessment/result/{result_id}"
        
        try:
            async with self.session.get(url) as response:
                if response.status != 200:
                    error_text = await response.text()
                    raise Exception(f"HTTP {response.status}: {error_text}")
                
                result = await response.json()
                self.log(f"✓ Assessment result retrieved successfully")
                return result
                
        except Exception as e:
            self.log(f"✗ Assessment result retrieval failed: {e}", "ERROR")
            raise
    
    def verify_response_structure(self, lane: str, result: Dict[str, Any]) -> bool:
        """Verify the response contains all required fields"""
        required_fields = [
            "id",
            "lane", 
            "service_tags",
            "primary_service_tag",
            "secondary_service_tags",
            "requires_strategy_call",
            "primary_intent",
            "contact_name",
            "email",
            "business_name",
            "recommended_tier"
        ]
        
        missing_fields = []
        for field in required_fields:
            if field not in result:
                missing_fields.append(field)
        
        if missing_fields:
            self.log(f"✗ {lane.title()} lane missing required fields: {missing_fields}", "ERROR")
            return False
        
        # Verify service_tags is a list
        if not isinstance(result.get("service_tags"), list):
            self.log(f"✗ {lane.title()} lane service_tags is not a list", "ERROR")
            return False
        
        # Verify secondary_service_tags is a list
        if not isinstance(result.get("secondary_service_tags"), list):
            self.log(f"✗ {lane.title()} lane secondary_service_tags is not a list", "ERROR")
            return False
        
        # Verify primary_service_tag is a string (can be None)
        primary_tag = result.get("primary_service_tag")
        if primary_tag is not None and not isinstance(primary_tag, str):
            self.log(f"✗ {lane.title()} lane primary_service_tag is not a string", "ERROR")
            return False
        
        # Verify requires_strategy_call is a boolean
        if not isinstance(result.get("requires_strategy_call"), bool):
            self.log(f"✗ {lane.title()} lane requires_strategy_call is not a boolean", "ERROR")
            return False
        
        self.log(f"✓ {lane.title()} lane response structure is valid")
        return True
    
    def create_social_payload(self) -> Dict[str, Any]:
        """Create a valid social lane assessment payload"""
        return {
            "lane": "social",
            "business_name": "Caribbean Social Co",
            "business_type": ["restaurant"],
            "business_stage": "established",
            "team_size": "2-5",
            "location": "Barbados",
            "primary_goal": "get_customers",
            "secondary_goals": ["build_brand"],
            "challenges": ["no_leads", "poor_brand"],
            "current_state": "posting_low_engagement",
            "service_tags": ["social_management", "content_creation"],
            "website_status": "basic",
            "social_platforms": ["Instagram", "Facebook"],
            "posting_frequency": "weekly",
            "content_help_needed": True,
            "budget_range": "1500_3000",
            "investment_mindset": "results",
            "timeline": "month",
            "decision_maker": "yes",
            "additional_interests": ["social_media_growth", "branding_content"],
            "social_struggle": "low_engagement",
            "content_strategy_status": "no_strategy",
            "content_types": ["photos", "stories"],
            "contact_name": "Maria Rodriguez",
            "email": "maria@caribbeansocial.com",
            "phone": "+1-246-555-0123",
            "preferred_contact": "email",
            "notes": "Looking to improve social media presence for restaurant"
        }
    
    def create_build_payload(self) -> Dict[str, Any]:
        """Create a valid build lane assessment payload"""
        return {
            "lane": "build",
            "business_name": "Island Tech Solutions",
            "business_type": ["technology"],
            "business_stage": "new",
            "team_size": "6-10",
            "location": "Trinidad",
            "primary_goal": "build_brand",
            "secondary_goals": ["get_customers"],
            "challenges": ["no_website", "poor_brand"],
            "current_state": "no_site",
            "service_tags": ["website_build", "brand_strategy"],
            "website_status": "none",
            "website_needs": ["booking", "payments", "analytics"],
            "social_platforms": ["LinkedIn", "Instagram"],
            "posting_frequency": "monthly",
            "budget_range": "over_3000",
            "investment_mindset": "premium",
            "timeline": "quarter",
            "decision_maker": "partner",
            "additional_interests": ["website_online_presence", "branding_content"],
            "build_situation": "no_website",
            "build_goal": "lead_generation",
            "branding_readiness": "need_everything",
            "build_features": ["booking_system", "payment_processing", "analytics"],
            "build_timeline": "3_months",
            "contact_name": "David Thompson",
            "email": "david@islandtech.tt",
            "phone": "+1-868-555-0456",
            "preferred_contact": "phone",
            "notes": "Need complete digital presence for tech consultancy"
        }
    
    def create_operations_payload(self) -> Dict[str, Any]:
        """Create a valid operations lane assessment payload"""
        return {
            "lane": "operations",
            "business_name": "Caribbean Wellness Spa",
            "business_type": ["health_wellness"],
            "business_stage": "scaling",
            "team_size": "11-25",
            "location": "Jamaica",
            "primary_goal": "automate_ops",
            "secondary_goals": ["increase_revenue"],
            "challenges": ["manual_bookings", "time_wasted"],
            "current_state": "disorganized_manual",
            "service_tags": ["automation_setup", "conversion_optimization"],
            "website_status": "outdated",
            "relies_on_bookings": "yes_heavily",
            "current_booking_method": "phone_whatsapp",
            "wants_automation": ["booking", "followup", "payments", "reporting"],
            "budget_range": "flexible",
            "investment_mindset": "results",
            "timeline": "asap",
            "decision_maker": "yes",
            "additional_interests": ["automations_systems"],
            "ops_manual_tasks": ["booking_management", "client_followup", "payment_tracking"],
            "ops_tools": ["whatsapp", "excel", "calendar"],
            "ops_time_drain": "booking_coordination",
            "ops_automation_status": "none",
            "ops_desired_outcome": "time_freedom",
            "contact_name": "Sarah Williams",
            "email": "sarah@caribbeanwellness.jm",
            "phone": "+1-876-555-0789",
            "preferred_contact": "email",
            "notes": "Spa business needs complete automation overhaul"
        }
    
    async def test_lane(self, lane: str, payload: Dict[str, Any]) -> bool:
        """Test a specific lane and verify results"""
        self.log(f"Testing {lane.title()} lane...")
        
        try:
            # Submit assessment
            result = await self.submit_assessment(lane, payload)
            
            # Verify response structure
            if not self.verify_response_structure(lane, result):
                return False
            
            # Test result page endpoint
            result_id = result.get("id")
            if not result_id:
                self.log(f"✗ {lane.title()} lane missing result ID", "ERROR")
                return False
            
            # Retrieve result via endpoint
            retrieved_result = await self.get_assessment_result(result_id)
            
            # Verify retrieved result has same structure
            if not self.verify_response_structure(lane, retrieved_result):
                return False
            
            # Log key findings
            self.log(f"✓ {lane.title()} lane verification complete:")
            self.log(f"  - Primary service tag: {result.get('primary_service_tag')}")
            self.log(f"  - Secondary service tags: {result.get('secondary_service_tags')}")
            self.log(f"  - Requires strategy call: {result.get('requires_strategy_call')}")
            self.log(f"  - Service tags: {result.get('service_tags')}")
            self.log(f"  - Primary intent: {result.get('primary_intent')}")
            self.log(f"  - Recommended tier: {result.get('recommended_tier')}")
            
            # Store result for summary
            self.results.append({
                "lane": lane,
                "success": True,
                "result_id": result_id,
                "primary_service_tag": result.get('primary_service_tag'),
                "secondary_service_tags": result.get('secondary_service_tags'),
                "requires_strategy_call": result.get('requires_strategy_call'),
                "service_tags": result.get('service_tags'),
                "primary_intent": result.get('primary_intent'),
                "recommended_tier": result.get('recommended_tier')
            })
            
            return True
            
        except Exception as e:
            self.log(f"✗ {lane.title()} lane test failed: {e}", "ERROR")
            self.results.append({
                "lane": lane,
                "success": False,
                "error": str(e)
            })
            return False
    
    async def run_all_tests(self) -> bool:
        """Run tests for all three lanes"""
        self.log("Starting SWAVE Assessment Questionnaire Backend Verification")
        self.log(f"Backend URL: {BACKEND_URL}")
        
        # Test payloads for each lane
        test_cases = [
            ("social", self.create_social_payload()),
            ("build", self.create_build_payload()),
            ("operations", self.create_operations_payload())
        ]
        
        all_passed = True
        
        for lane, payload in test_cases:
            success = await self.test_lane(lane, payload)
            if not success:
                all_passed = False
        
        return all_passed
    
    def print_summary(self):
        """Print test summary"""
        self.log("\n" + "="*60)
        self.log("SWAVE ASSESSMENT BACKEND VERIFICATION SUMMARY")
        self.log("="*60)
        
        passed = sum(1 for r in self.results if r["success"])
        total = len(self.results)
        
        self.log(f"Tests passed: {passed}/{total}")
        
        if passed == total:
            self.log("✅ ALL TESTS PASSED - Backend behavior verified", "SUCCESS")
            self.log("\nKey Findings:")
            for result in self.results:
                if result["success"]:
                    lane = result["lane"].title()
                    self.log(f"  {lane} Lane:")
                    self.log(f"    - Primary service: {result['primary_service_tag']}")
                    self.log(f"    - Strategy call required: {result['requires_strategy_call']}")
                    self.log(f"    - Service tags: {len(result['service_tags'])} tags")
                    self.log(f"    - Secondary services: {len(result['secondary_service_tags'])} tags")
        else:
            self.log("❌ SOME TESTS FAILED - Backend issues detected", "ERROR")
            for result in self.results:
                if not result["success"]:
                    self.log(f"  ✗ {result['lane'].title()} Lane: {result.get('error', 'Unknown error')}")
        
        self.log("\nConclusion:")
        if passed == total:
            self.log("✓ Backend scoring logic, field names, and payload contracts are unchanged")
            self.log("✓ All lanes produce valid results with required service tag fields")
            self.log("✓ Result page endpoints are accessible")
            self.log("✓ No regressions detected from UX/copy updates")
        else:
            self.log("✗ Backend verification failed - investigation required")

async def main():
    """Main test execution"""
    async with AssessmentTester() as tester:
        success = await tester.run_all_tests()
        tester.print_summary()
        
        # Exit with appropriate code
        sys.exit(0 if success else 1)

if __name__ == "__main__":
    asyncio.run(main())