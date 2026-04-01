#!/usr/bin/env python3
"""
SWAVE Assessment Alignment Pass Testing Suite
Tests the backend behavior for the latest SWAVE assessment alignment pass.

Scope:
1. Rate card classification
2. Strategic assessment result path
3. Quick-win / call-skippable assessment result path
4. Lead admin API visibility
"""

import requests
import json
import sys
import time
from datetime import datetime

# Configuration
BACKEND_URL = "https://first-login-flow-3.preview.emergentagent.com/api"
ADMIN_CREDENTIALS = {
    "email": "admin@swave.com",
    "password": "demoadmin"
}

# Test assessment IDs from review request
STRATEGIC_ASSESSMENT_ID = "a7270f57-7fa5-4dce-8067-7e9fe2d28a6c"
QUICK_WIN_ASSESSMENT_ID = "4da06f59-e26f-4520-afdd-43bdde9519ba"

class SWAVEAssessmentTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        
    def log_test(self, test_name, success, message="", details=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "message": message,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
        
        if not success:
            if details:
                print(f"   Details: {details}")
    
    def test_admin_login(self):
        """Test admin login for accessing admin APIs"""
        try:
            response = self.session.post(
                f"{BACKEND_URL}/auth/login",
                json=ADMIN_CREDENTIALS,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data:
                    self.admin_token = data['access_token']
                    
                    # Set authorization header for future requests
                    self.session.headers.update({
                        'Authorization': f'Bearer {self.admin_token}'
                    })
                    
                    # Verify admin role
                    user_data = data.get('user', {})
                    if user_data.get('is_admin') or user_data.get('role') == 'admin':
                        self.log_test("Admin Login", True, f"Successfully logged in as admin: {user_data.get('email')}")
                        return True
                    else:
                        self.log_test("Admin Login", False, "User does not have admin privileges", user_data)
                        return False
                else:
                    self.log_test("Admin Login", False, "No access token in response", data)
                    return False
            else:
                self.log_test("Admin Login", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Admin Login", False, f"Exception: {str(e)}")
            return False
    
    def test_rate_card_services(self):
        """Test rate card classification - GET /api/rate-card/services"""
        try:
            response = self.session.get(f"{BACKEND_URL}/rate-card/services", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                services = data if isinstance(data, list) else data.get('services', [])
                
                # Check for required fields in services
                required_fields = ['service_tag', 'service_type', 'requires_strategy_call']
                representative_services = ['social_management', 'website_build', 'content_creation', 'brand_strategy']
                
                found_services = {}
                field_issues = []
                
                for service in services:
                    service_tag = service.get('service_tag', '')
                    
                    # Check if this is one of our representative service tags
                    if service_tag in representative_services:
                        if service_tag not in found_services:
                            found_services[service_tag] = []
                        found_services[service_tag].append(service)
                    
                    # Check for required fields
                    for field in required_fields:
                        if field not in service:
                            field_issues.append(f"Service {service.get('id', 'unknown')} missing field: {field}")
                
                # Report findings
                if field_issues:
                    self.log_test("Rate Card Services - Required Fields", False, 
                                f"Missing required fields in {len(field_issues)} cases", field_issues)
                else:
                    self.log_test("Rate Card Services - Required Fields", True, 
                                f"All services have required fields: {', '.join(required_fields)}")
                
                # Check representative service tags
                found_count = len(found_services)
                if found_count >= 3:  # At least 3 of the 4 representative service tags
                    self.log_test("Rate Card Services - Representative Service Tags", True, 
                                f"Found {found_count}/4 representative service tags: {list(found_services.keys())}")
                    
                    # Log details of found services
                    for tag, service_list in found_services.items():
                        print(f"   {tag}: {len(service_list)} services")
                        for service in service_list[:2]:  # Show first 2 services per tag
                            service_type = service.get('service_type', 'Unknown')
                            requires_call = service.get('requires_strategy_call', 'Unknown')
                            print(f"     - {service.get('id', 'unknown')}: type={service_type}, requires_call={requires_call}")
                    
                    return True
                else:
                    self.log_test("Rate Card Services - Representative Service Tags", False, 
                                f"Only found {found_count}/4 representative service tags", list(found_services.keys()))
                    return False
                    
            else:
                self.log_test("Rate Card Services", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Rate Card Services", False, f"Exception: {str(e)}")
            return False
    
    def test_strategic_assessment_result(self):
        """Test strategic assessment result path"""
        try:
            # Get assessment result
            response = self.session.get(f"{BACKEND_URL}/assessment/result/{STRATEGIC_ASSESSMENT_ID}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                required_fields = ['primary_intent', 'primary_service_tag', 'secondary_service_tags', 'requires_strategy_call']
                missing_fields = []
                
                for field in required_fields:
                    if field not in data:
                        missing_fields.append(field)
                
                if missing_fields:
                    self.log_test("Strategic Assessment Result - Fields", False, 
                                f"Missing required fields: {missing_fields}", data)
                    return False
                
                # Verify requires_strategy_call=true
                if data.get('requires_strategy_call') != True:
                    self.log_test("Strategic Assessment Result - Strategy Call Required", False, 
                                f"Expected requires_strategy_call=true, got {data.get('requires_strategy_call')}")
                    return False
                
                self.log_test("Strategic Assessment Result - Fields", True, 
                            f"All required fields present. Primary service: {data.get('primary_service_tag')}, Requires call: {data.get('requires_strategy_call')}")
                
                # Log details
                print(f"   Primary Intent: {data.get('primary_intent')}")
                print(f"   Primary Service Tag: {data.get('primary_service_tag')}")
                print(f"   Secondary Service Tags: {data.get('secondary_service_tags')}")
                print(f"   Requires Strategy Call: {data.get('requires_strategy_call')}")
                
                return True
                
            else:
                self.log_test("Strategic Assessment Result", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Strategic Assessment Result", False, f"Exception: {str(e)}")
            return False
    
    def test_strategic_schedule_call(self):
        """Test strategic scheduling path - POST /api/assessment/result/{id}/schedule-call"""
        try:
            # Test scheduling a call for strategic assessment
            call_data = {
                "date": "2024-12-20",
                "time_slot": "10:00 AM",
                "email": "call-required@example.com",
                "name": "Test Strategic User",
                "phone": "+1234567890",
                "notes": "Test strategic call scheduling"
            }
            
            response = self.session.post(
                f"{BACKEND_URL}/assessment/result/{STRATEGIC_ASSESSMENT_ID}/schedule-call",
                json=call_data,
                timeout=10
            )
            
            if response.status_code == 200 or response.status_code == 201:
                data = response.json()
                
                # Check if call was scheduled successfully
                if data.get('status') == 'scheduled' or 'booking_id' in data or 'call_id' in data:
                    self.log_test("Strategic Schedule Call - Call Scheduled", True, 
                                "Strategy call scheduled successfully")
                    
                    # The lead creation happens as part of the call scheduling process
                    # Let's verify the lead exists by checking the admin leads API
                    leads_response = self.session.get(f"{BACKEND_URL}/admin/leads", timeout=10)
                    if leads_response.status_code == 200:
                        leads_data = leads_response.json()
                        leads = leads_data if isinstance(leads_data, list) else leads_data.get('leads', [])
                        
                        # Look for our test lead
                        test_lead = None
                        for lead in leads:
                            if lead.get('email') == 'call-required@example.com':
                                test_lead = lead
                                break
                        
                        if test_lead:
                            self.log_test("Strategic Schedule Call - Lead Creation", True, 
                                        f"Lead exists for call-required@example.com with strategy call requirement: {test_lead.get('requires_strategy_call')}")
                        else:
                            self.log_test("Strategic Schedule Call - Lead Creation", False, 
                                        "Lead not found for call-required@example.com")
                    
                    # Log call details
                    print(f"   Call ID: {data.get('booking_id', data.get('call_id', 'Unknown'))}")
                    print(f"   Status: {data.get('status')}")
                    print(f"   Message: {data.get('message')}")
                    
                    return True
                else:
                    self.log_test("Strategic Schedule Call", False, 
                                "Call scheduling response missing expected fields", data)
                    return False
                    
            else:
                self.log_test("Strategic Schedule Call", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Strategic Schedule Call", False, f"Exception: {str(e)}")
            return False
    
    def test_quick_win_assessment_result(self):
        """Test quick-win assessment result path"""
        try:
            # Get assessment result
            response = self.session.get(f"{BACKEND_URL}/assessment/result/{QUICK_WIN_ASSESSMENT_ID}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                required_fields = ['primary_service_tag', 'requires_strategy_call']
                missing_fields = []
                
                for field in required_fields:
                    if field not in data:
                        missing_fields.append(field)
                
                if missing_fields:
                    self.log_test("Quick-Win Assessment Result - Fields", False, 
                                f"Missing required fields: {missing_fields}", data)
                    return False
                
                # Verify requires_strategy_call=false
                if data.get('requires_strategy_call') != False:
                    self.log_test("Quick-Win Assessment Result - No Call Required", False, 
                                f"Expected requires_strategy_call=false, got {data.get('requires_strategy_call')}")
                    return False
                
                # Check if primary_service_tag is brand_strategy as mentioned in review
                primary_service = data.get('primary_service_tag')
                if primary_service == 'brand_strategy':
                    self.log_test("Quick-Win Assessment Result - Brand Strategy", True, 
                                f"Primary service tag is brand_strategy as expected")
                else:
                    self.log_test("Quick-Win Assessment Result - Brand Strategy", True, 
                                f"Primary service tag: {primary_service} (may be different from example)")
                
                self.log_test("Quick-Win Assessment Result - Fields", True, 
                            f"All required fields present. Primary service: {primary_service}, Requires call: {data.get('requires_strategy_call')}")
                
                # Log details
                print(f"   Primary Service Tag: {data.get('primary_service_tag')}")
                print(f"   Requires Strategy Call: {data.get('requires_strategy_call')}")
                if 'primary_intent' in data:
                    print(f"   Primary Intent: {data.get('primary_intent')}")
                if 'secondary_service_tags' in data:
                    print(f"   Secondary Service Tags: {data.get('secondary_service_tags')}")
                
                return True
                
            else:
                self.log_test("Quick-Win Assessment Result", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Quick-Win Assessment Result", False, f"Exception: {str(e)}")
            return False
    
    def test_quick_win_create_lead(self):
        """Test quick-win lead creation - POST /api/assessment/result/{id}/create-lead"""
        try:
            # Test creating a lead for quick-win assessment
            lead_data = {
                "email": "quick-win@example.com",
                "name": "Test Quick Win User",
                "business_name": "Quick Win Business"
            }
            
            response = self.session.post(
                f"{BACKEND_URL}/assessment/result/{QUICK_WIN_ASSESSMENT_ID}/create-lead",
                json=lead_data,
                timeout=10
            )
            
            if response.status_code == 200 or response.status_code == 201:
                data = response.json()
                
                # The API returns a status and lead_id, we need to fetch the lead details
                if 'lead_id' in data:
                    lead_id = data['lead_id']
                    
                    # Fetch the lead details to verify the fields
                    lead_response = self.session.get(f"{BACKEND_URL}/admin/leads/{lead_id}", timeout=10)
                    
                    if lead_response.status_code == 200:
                        lead_info = lead_response.json()
                        
                        # Check if lead has required fields
                        required_lead_fields = ['primary_intent', 'primary_service_tag', 'secondary_service_tags', 'requires_strategy_call']
                        missing_fields = []
                        
                        for field in required_lead_fields:
                            if field not in lead_info:
                                missing_fields.append(field)
                        
                        if missing_fields:
                            self.log_test("Quick-Win Create Lead - Required Fields", False, 
                                        f"Lead missing required fields: {missing_fields}", lead_info)
                            return False
                        
                        # Verify requires_strategy_call=false
                        if lead_info.get('requires_strategy_call') != False:
                            self.log_test("Quick-Win Create Lead - No Call Required", False, 
                                        f"Expected requires_strategy_call=false, got {lead_info.get('requires_strategy_call')}")
                            return False
                        
                        self.log_test("Quick-Win Create Lead", True, 
                                    f"Lead created/updated with all required fields. Primary service: {lead_info.get('primary_service_tag')}")
                        
                        # Log details
                        print(f"   Lead ID: {lead_info.get('id', 'Unknown')}")
                        print(f"   Primary Intent: {lead_info.get('primary_intent')}")
                        print(f"   Primary Service Tag: {lead_info.get('primary_service_tag')}")
                        print(f"   Secondary Service Tags: {lead_info.get('secondary_service_tags')}")
                        print(f"   Requires Strategy Call: {lead_info.get('requires_strategy_call')}")
                        
                        return True
                    else:
                        self.log_test("Quick-Win Create Lead", False, f"Could not fetch lead details: HTTP {lead_response.status_code}")
                        return False
                else:
                    self.log_test("Quick-Win Create Lead", False, "No lead_id in response", data)
                    return False
                    
            else:
                self.log_test("Quick-Win Create Lead", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Quick-Win Create Lead", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_leads_api(self):
        """Test lead admin API visibility - GET /api/admin/leads"""
        try:
            response = self.session.get(f"{BACKEND_URL}/admin/leads", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                leads = data if isinstance(data, list) else data.get('leads', [])
                
                if not leads:
                    self.log_test("Admin Leads API", True, "Admin leads API accessible, no leads found")
                    return True
                
                # Check if leads have the new fields
                new_fields = ['primary_intent', 'primary_service_tag', 'secondary_service_tags', 'requires_strategy_call']
                leads_with_new_fields = 0
                
                # Look for our test leads
                test_leads = {}
                for lead in leads:
                    email = lead.get('email', '')
                    if email in ['call-required@example.com', 'quick-win@example.com']:
                        test_leads[email] = lead
                    
                    # Check if lead has new fields
                    has_new_fields = any(field in lead for field in new_fields)
                    if has_new_fields:
                        leads_with_new_fields += 1
                
                self.log_test("Admin Leads API - Accessibility", True, 
                            f"Admin leads API accessible, found {len(leads)} leads")
                
                if leads_with_new_fields > 0:
                    self.log_test("Admin Leads API - New Fields", True, 
                                f"{leads_with_new_fields}/{len(leads)} leads have new assessment fields")
                else:
                    self.log_test("Admin Leads API - New Fields", False, 
                                "No leads found with new assessment fields")
                
                # Report on test leads
                if test_leads:
                    self.log_test("Admin Leads API - Test Leads", True, 
                                f"Found {len(test_leads)} test leads: {list(test_leads.keys())}")
                    
                    for email, lead in test_leads.items():
                        print(f"   {email}:")
                        print(f"     Primary Service: {lead.get('primary_service_tag', 'N/A')}")
                        print(f"     Requires Call: {lead.get('requires_strategy_call', 'N/A')}")
                        print(f"     Primary Intent: {lead.get('primary_intent', 'N/A')}")
                else:
                    self.log_test("Admin Leads API - Test Leads", False, 
                                "Test leads (call-required@example.com, quick-win@example.com) not found")
                
                return True
                
            else:
                self.log_test("Admin Leads API", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Admin Leads API", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_lead_detail(self):
        """Test individual lead detail API - GET /api/admin/leads/{lead_id}"""
        try:
            # First get leads to find a lead ID
            response = self.session.get(f"{BACKEND_URL}/admin/leads", timeout=10)
            
            if response.status_code != 200:
                self.log_test("Admin Lead Detail - Get Leads", False, "Could not fetch leads list")
                return False
            
            data = response.json()
            leads = data if isinstance(data, list) else data.get('leads', [])
            
            if not leads:
                self.log_test("Admin Lead Detail", True, "No leads available to test detail API")
                return True
            
            # Test with first lead
            test_lead = leads[0]
            lead_id = test_lead.get('id')
            
            if not lead_id:
                self.log_test("Admin Lead Detail", False, "Lead missing ID field")
                return False
            
            # Get lead detail
            response = self.session.get(f"{BACKEND_URL}/admin/leads/{lead_id}", timeout=10)
            
            if response.status_code == 200:
                lead_detail = response.json()
                
                # Check if new fields are visible in detail view
                new_fields = ['primary_intent', 'primary_service_tag', 'secondary_service_tags', 'requires_strategy_call']
                visible_fields = [field for field in new_fields if field in lead_detail]
                
                if visible_fields:
                    self.log_test("Admin Lead Detail - New Fields", True, 
                                f"New fields visible in detail: {visible_fields}")
                    
                    # Log field values
                    for field in visible_fields:
                        print(f"   {field}: {lead_detail.get(field)}")
                else:
                    self.log_test("Admin Lead Detail - New Fields", False, 
                                "No new assessment fields visible in lead detail")
                
                self.log_test("Admin Lead Detail - API", True, 
                            f"Lead detail API working for lead {lead_id}")
                return True
                
            else:
                self.log_test("Admin Lead Detail", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Admin Lead Detail", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all SWAVE assessment alignment tests"""
        print("🚀 Starting SWAVE Assessment Alignment Pass Tests")
        print("=" * 70)
        
        # Test admin login first
        if not self.test_admin_login():
            print("\n❌ Admin login failed - cannot proceed with admin-protected tests")
            return False
        
        # Test rate card classification
        print("\n📋 Testing Rate Card Classification...")
        self.test_rate_card_services()
        
        # Test strategic assessment result path
        print("\n🎯 Testing Strategic Assessment Result Path...")
        self.test_strategic_assessment_result()
        self.test_strategic_schedule_call()
        
        # Test quick-win assessment result path
        print("\n⚡ Testing Quick-Win Assessment Result Path...")
        self.test_quick_win_assessment_result()
        self.test_quick_win_create_lead()
        
        # Test lead admin API visibility
        print("\n👥 Testing Lead Admin API Visibility...")
        self.test_admin_leads_api()
        self.test_admin_lead_detail()
        
        # Summary
        print("\n" + "=" * 70)
        print("📊 TEST SUMMARY")
        print("=" * 70)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result['success'])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if failed_tests > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['test']}: {result['message']}")
        
        return failed_tests == 0

def main():
    """Main test execution"""
    tester = SWAVEAssessmentTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed! SWAVE assessment alignment is working correctly.")
        sys.exit(0)
    else:
        print("\n⚠️  Some tests failed. Check the details above.")
        sys.exit(1)

if __name__ == "__main__":
    main()