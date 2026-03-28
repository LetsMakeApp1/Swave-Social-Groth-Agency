#!/usr/bin/env python3
"""
SWAVE Rate Card Backend Testing Suite
Tests the rate card refactor functionality including:
1. Admin authentication
2. Rate card CRUD operations
3. Assessment pricing integration
4. Service schema validation
5. Tier management
"""

import requests
import json
import sys
import os
from datetime import datetime

# Configuration
BASE_URL = "https://swave-rate-card.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class RateCardTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        
    def log_test(self, test_name, success, details="", error=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "error": str(error) if error else None,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        print(f"{status} {test_name}")
        if details:
            print(f"    {details}")
        if error:
            print(f"    Error: {error}")
        print()
        
    def test_admin_login(self):
        """Test 1: Admin login works"""
        try:
            response = self.session.post(f"{API_BASE}/auth/login", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            })
            
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("access_token")
                if self.admin_token:
                    self.session.headers.update({
                        "Authorization": f"Bearer {self.admin_token}"
                    })
                    self.log_test("Admin Login", True, f"Successfully authenticated as {ADMIN_EMAIL}")
                    return True
                else:
                    self.log_test("Admin Login", False, "No access token in response")
                    return False
            else:
                self.log_test("Admin Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Admin Login", False, error=e)
            return False
    
    def test_get_rate_card(self):
        """Test 2: GET /api/rate-card/ returns normalized rate card data"""
        try:
            response = self.session.get(f"{API_BASE}/rate-card/")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify structure
                required_fields = ["services", "tiers", "currency", "upgrade_pricing"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("GET Rate Card", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Verify services have expanded schema
                services = data.get("services", [])
                if not services:
                    self.log_test("GET Rate Card", False, "No services found")
                    return False
                
                # Check first service for expanded fields
                first_service = services[0]
                expanded_fields = [
                    "service_category", "service_name", "package_tier", "service_type",
                    "price_range_ec", "setup_fee", "commitment_period", "whats_included",
                    "deliverables_output", "content_type", "platforms_covered", "not_included",
                    "limitations", "add_ons_available", "purpose_goal", "best_for",
                    "expected_outcome", "client_responsibilities", "delivery_timeline",
                    "workflow_stage", "assigned_team_member", "payment_structure",
                    "billing_cycle", "contract_length", "renewal_review_point", "service_tagging"
                ]
                
                present_fields = [field for field in expanded_fields if field in first_service]
                
                self.log_test("GET Rate Card", True, 
                    f"Found {len(services)} services, {len(data.get('tiers', {}))} tiers. "
                    f"Expanded schema fields present: {len(present_fields)}/{len(expanded_fields)}")
                return True
                
            else:
                self.log_test("GET Rate Card", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Rate Card", False, error=e)
            return False
    
    def test_put_rate_card(self):
        """Test 3: PUT /api/rate-card/ succeeds with auth (this used to fail)"""
        try:
            # First get current rate card
            get_response = self.session.get(f"{API_BASE}/rate-card/")
            if get_response.status_code != 200:
                self.log_test("PUT Rate Card", False, "Could not fetch current rate card")
                return False
            
            current_data = get_response.json()
            
            # Make a small update to test the endpoint
            update_payload = {
                "currency": current_data.get("currency", "XCD"),
                "services": current_data.get("services", [])[:5]  # Just first 5 services
            }
            
            response = self.session.put(f"{API_BASE}/rate-card/", json=update_payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "updated":
                    self.log_test("PUT Rate Card", True, "Successfully updated rate card with auth")
                    return True
                else:
                    self.log_test("PUT Rate Card", False, f"Unexpected response: {data}")
                    return False
            else:
                self.log_test("PUT Rate Card", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("PUT Rate Card", False, error=e)
            return False
    
    def test_put_service(self):
        """Test 4: PUT /api/rate-card/services/{id} succeeds with normalized payload"""
        try:
            # Get current services
            get_response = self.session.get(f"{API_BASE}/rate-card/")
            if get_response.status_code != 200:
                self.log_test("PUT Service", False, "Could not fetch current rate card")
                return False
            
            services = get_response.json().get("services", [])
            if not services:
                self.log_test("PUT Service", False, "No services found to update")
                return False
            
            # Update first service
            service_id = services[0]["id"]
            update_payload = {
                "id": service_id,
                "service_name": "Updated Test Service",
                "service_category": "testing",
                "price_range_ec": {"min": 100, "max": 200},
                "setup_fee": 50,
                "whats_included": ["Test feature 1", "Test feature 2"],
                "service_type": "project",
                "requires_strategy_call": False
            }
            
            response = self.session.put(f"{API_BASE}/rate-card/services/{service_id}", json=update_payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "updated":
                    self.log_test("PUT Service", True, f"Successfully updated service {service_id}")
                    return True
                else:
                    self.log_test("PUT Service", False, f"Unexpected response: {data}")
                    return False
            else:
                self.log_test("PUT Service", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("PUT Service", False, error=e)
            return False
    
    def test_put_tier(self):
        """Test 5: PUT /api/rate-card/tiers/{tier_id} succeeds"""
        try:
            # Update starter tier
            tier_id = "starter"
            update_payload = {
                "name": "Starter Plus",
                "description": "Enhanced starter package for testing",
                "monthly_cost": 175,
                "features": ["Enhanced feature 1", "Enhanced feature 2"]
            }
            
            response = self.session.put(f"{API_BASE}/rate-card/tiers/{tier_id}", json=update_payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "updated":
                    self.log_test("PUT Tier", True, f"Successfully updated tier {tier_id}")
                    return True
                else:
                    self.log_test("PUT Tier", False, f"Unexpected response: {data}")
                    return False
            else:
                self.log_test("PUT Tier", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("PUT Tier", False, error=e)
            return False
    
    def test_assessment_pricing(self):
        """Test 6: GET /api/assessment/pricing now resolves from rate card"""
        try:
            response = self.session.get(f"{API_BASE}/assessment/pricing")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify structure matches rate card format
                required_fields = ["tiers", "website_packages", "app_packages", "currency"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("Assessment Pricing", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Verify tiers structure
                tiers = data.get("tiers", {})
                expected_tiers = ["starter", "growth", "scale"]
                found_tiers = [tier for tier in expected_tiers if tier in tiers]
                
                if len(found_tiers) != len(expected_tiers):
                    self.log_test("Assessment Pricing", False, f"Expected tiers {expected_tiers}, found {found_tiers}")
                    return False
                
                # Verify tier has required pricing fields
                starter_tier = tiers.get("starter", {})
                tier_fields = ["name", "description", "monthly_cost", "setup_min", "setup_max", "features", "limits"]
                missing_tier_fields = [field for field in tier_fields if field not in starter_tier]
                
                if missing_tier_fields:
                    self.log_test("Assessment Pricing", False, f"Starter tier missing fields: {missing_tier_fields}")
                    return False
                
                self.log_test("Assessment Pricing", True, 
                    f"Found {len(found_tiers)} tiers, {len(data.get('website_packages', {}))} website packages, "
                    f"{len(data.get('app_packages', {}))} app packages")
                return True
                
            else:
                self.log_test("Assessment Pricing", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Assessment Pricing", False, error=e)
            return False
    
    def test_expanded_service_schema(self):
        """Test 7: Rate card response includes expanded service schema fields"""
        try:
            response = self.session.get(f"{API_BASE}/rate-card/services")
            
            if response.status_code == 200:
                data = response.json()
                services = data.get("services", [])
                
                if not services:
                    self.log_test("Expanded Service Schema", False, "No services found")
                    return False
                
                # Check expanded fields on all services
                expanded_fields = [
                    "service_category", "service_name", "package_tier", "service_type",
                    "price_range_ec", "setup_fee", "commitment_period", "whats_included",
                    "deliverables_output", "content_type", "platforms_covered", "not_included",
                    "limitations", "add_ons_available", "purpose_goal", "best_for",
                    "expected_outcome", "client_responsibilities", "delivery_timeline",
                    "workflow_stage", "assigned_team_member", "payment_structure",
                    "billing_cycle", "contract_length", "renewal_review_point", "service_tagging"
                ]
                
                total_fields_found = 0
                services_checked = min(3, len(services))  # Check first 3 services
                
                for i, service in enumerate(services[:services_checked]):
                    fields_present = sum(1 for field in expanded_fields if field in service)
                    total_fields_found += fields_present
                
                avg_fields = total_fields_found / services_checked if services_checked > 0 else 0
                
                if avg_fields >= len(expanded_fields) * 0.8:  # At least 80% of fields present
                    self.log_test("Expanded Service Schema", True, 
                        f"Services have expanded schema. Average {avg_fields:.1f}/{len(expanded_fields)} fields per service")
                    return True
                else:
                    self.log_test("Expanded Service Schema", False, 
                        f"Insufficient expanded fields. Average {avg_fields:.1f}/{len(expanded_fields)} fields per service")
                    return False
                
            else:
                self.log_test("Expanded Service Schema", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Expanded Service Schema", False, error=e)
            return False
    
    def test_no_objectid_serialization(self):
        """Test 8: No ObjectId serialization issues or 500 errors"""
        try:
            endpoints_to_test = [
                "/rate-card/",
                "/rate-card/services",
                "/rate-card/tiers",
                "/assessment/pricing"
            ]
            
            all_passed = True
            tested_endpoints = []
            
            for endpoint in endpoints_to_test:
                response = self.session.get(f"{API_BASE}{endpoint}")
                
                if response.status_code == 500:
                    self.log_test("No ObjectId Serialization", False, f"500 error on {endpoint}")
                    all_passed = False
                    break
                
                if response.status_code == 200:
                    try:
                        data = response.json()
                        # Check if response is valid JSON and doesn't contain ObjectId strings
                        json_str = json.dumps(data)
                        if "ObjectId(" in json_str:
                            self.log_test("No ObjectId Serialization", False, f"ObjectId found in {endpoint} response")
                            all_passed = False
                            break
                        tested_endpoints.append(endpoint)
                    except json.JSONDecodeError:
                        self.log_test("No ObjectId Serialization", False, f"Invalid JSON response from {endpoint}")
                        all_passed = False
                        break
            
            if all_passed:
                self.log_test("No ObjectId Serialization", True, 
                    f"All {len(tested_endpoints)} endpoints return valid JSON without ObjectId issues")
                return True
            else:
                return False
                
        except Exception as e:
            self.log_test("No ObjectId Serialization", False, error=e)
            return False
    
    def test_tier_limits_from_rate_card(self):
        """Test 9: Tier limits used for intelligence-style reads come from rate card"""
        try:
            # Test assessment pricing to see if it uses rate card tiers
            response = self.session.get(f"{API_BASE}/assessment/pricing")
            
            if response.status_code != 200:
                self.log_test("Tier Limits from Rate Card", False, "Could not fetch assessment pricing")
                return False
            
            assessment_data = response.json()
            
            # Get rate card directly
            rate_card_response = self.session.get(f"{API_BASE}/rate-card/")
            if rate_card_response.status_code != 200:
                self.log_test("Tier Limits from Rate Card", False, "Could not fetch rate card")
                return False
            
            rate_card_data = rate_card_response.json()
            
            # Compare tier data between assessment pricing and rate card
            assessment_tiers = assessment_data.get("tiers", {})
            rate_card_tiers = rate_card_data.get("tiers", {})
            
            matches = 0
            total_checks = 0
            
            for tier_id in ["starter", "growth", "scale"]:
                if tier_id in assessment_tiers and tier_id in rate_card_tiers:
                    assessment_tier = assessment_tiers[tier_id]
                    rate_card_tier = rate_card_tiers[tier_id]
                    
                    # Check if monthly costs match
                    assessment_cost = assessment_tier.get("monthly_cost", 0)
                    rate_card_cost = rate_card_tier.get("monthly_cost", 0)
                    
                    if assessment_cost == rate_card_cost:
                        matches += 1
                    total_checks += 1
            
            if matches == total_checks and total_checks > 0:
                self.log_test("Tier Limits from Rate Card", True, 
                    f"Assessment pricing uses rate card tier data ({matches}/{total_checks} tiers match)")
                return True
            else:
                self.log_test("Tier Limits from Rate Card", False, 
                    f"Tier data mismatch between assessment and rate card ({matches}/{total_checks} match)")
                return False
                
        except Exception as e:
            self.log_test("Tier Limits from Rate Card", False, error=e)
            return False
    
    def run_all_tests(self):
        """Run all rate card tests"""
        print("🚀 Starting SWAVE Rate Card Backend Testing Suite")
        print("=" * 60)
        print()
        
        # Test 1: Admin login
        if not self.test_admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        # Test 2-9: Rate card functionality
        tests = [
            self.test_get_rate_card,
            self.test_put_rate_card,
            self.test_put_service,
            self.test_put_tier,
            self.test_assessment_pricing,
            self.test_expanded_service_schema,
            self.test_no_objectid_serialization,
            self.test_tier_limits_from_rate_card
        ]
        
        for test in tests:
            test()
        
        # Summary
        print("=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        print()
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! Rate card refactor is working correctly.")
        else:
            print("⚠️  Some tests failed. Please review the issues above.")
            
        return passed == total

def main():
    """Main test runner"""
    tester = RateCardTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()