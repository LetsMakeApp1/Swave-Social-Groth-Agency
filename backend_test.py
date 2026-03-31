#!/usr/bin/env python3
"""
SWAVE Public Site CMS - Services Pages Extension Backend Verification
Testing all Services Pages APIs as requested in the review.
"""

import requests
import json
import sys
import os
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = os.getenv('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class ServicesPagesBackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        
    def log_test(self, test_name, success, details="", error=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "status": status,
            "success": success,
            "details": details,
            "error": str(error) if error else None,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        print(f"{status}: {test_name}")
        if details:
            print(f"    {details}")
        if error:
            print(f"    Error: {error}")
        print()

    def admin_login(self):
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
                    self.session.headers.update({"Authorization": f"Bearer {self.admin_token}"})
                    self.log_test(
                        "Admin Login", 
                        True, 
                        f"Successfully authenticated with {ADMIN_EMAIL} and received JWT token"
                    )
                    return True
                else:
                    self.log_test("Admin Login", False, "No access token in response", response.text)
                    return False
            else:
                self.log_test("Admin Login", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Admin Login", False, error=e)
            return False

    def test_get_services_content(self):
        """Test 2: GET /api/admin/public-site/services returns structured draft/published services-page content"""
        try:
            response = self.session.get(f"{API_BASE}/admin/public-site/services")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify structure
                required_fields = ["page", "draft", "published", "previous_published", "updated_at", "published_at"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test(
                        "GET Services Content", 
                        False, 
                        f"Missing required fields: {missing_fields}"
                    )
                    return False
                
                # Verify it's services page
                if data.get("page") != "services":
                    self.log_test(
                        "GET Services Content", 
                        False, 
                        f"Expected page='services', got '{data.get('page')}'"
                    )
                    return False
                
                # Verify services-specific content structure
                draft = data.get("draft", {})
                services_sections = ["list_page", "detail_defaults", "service_overrides", "seo"]
                found_sections = [section for section in services_sections if section in draft]
                
                self.log_test(
                    "GET Services Content", 
                    True, 
                    f"Retrieved services page with {len(found_sections)}/{len(services_sections)} expected sections: {found_sections}"
                )
                return True
                
            else:
                self.log_test(
                    "GET Services Content", 
                    False, 
                    f"HTTP {response.status_code}", 
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("GET Services Content", False, error=e)
            return False

    def test_put_services_draft(self):
        """Test 3: PUT /api/admin/public-site/services/draft saves services-page draft content"""
        try:
            # First get current content
            get_response = self.session.get(f"{API_BASE}/admin/public-site/services")
            if get_response.status_code != 200:
                self.log_test("PUT Services Draft", False, "Could not get current content for test")
                return False
            
            current_data = get_response.json()
            draft_content = current_data.get("draft", {})
            
            # Make a test modification to list_page pricing_note
            test_content = draft_content.copy()
            if "list_page" not in test_content:
                test_content["list_page"] = {}
            
            original_note = test_content["list_page"].get("pricing_note", "")
            test_note = f"TEST DRAFT UPDATE - {datetime.now().isoformat()}"
            test_content["list_page"]["pricing_note"] = test_note
            
            # Save draft
            response = self.session.put(f"{API_BASE}/admin/public-site/services/draft", json={
                "content": test_content
            })
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify the change was saved
                saved_note = data.get("draft", {}).get("list_page", {}).get("pricing_note", "")
                if saved_note == test_note:
                    self.log_test(
                        "PUT Services Draft", 
                        True, 
                        f"Successfully saved draft content with test modification to pricing_note"
                    )
                    
                    # Restore original content
                    test_content["list_page"]["pricing_note"] = original_note
                    self.session.put(f"{API_BASE}/admin/public-site/services/draft", json={
                        "content": test_content
                    })
                    
                    return True
                else:
                    self.log_test(
                        "PUT Services Draft", 
                        False, 
                        f"Draft content not saved correctly. Expected: {test_note}, Got: {saved_note}"
                    )
                    return False
            else:
                self.log_test(
                    "PUT Services Draft", 
                    False, 
                    f"HTTP {response.status_code}", 
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("PUT Services Draft", False, error=e)
            return False

    def test_post_services_publish(self):
        """Test 4: POST /api/admin/public-site/services/publish publishes the current services draft"""
        try:
            # First make a draft change to test publishing
            get_response = self.session.get(f"{API_BASE}/admin/public-site/services")
            if get_response.status_code != 200:
                self.log_test("POST Services Publish", False, "Could not get current content for test")
                return False
            
            current_data = get_response.json()
            draft_content = current_data.get("draft", {})
            
            # Make a test modification
            test_content = draft_content.copy()
            if "list_page" not in test_content:
                test_content["list_page"] = {}
            
            original_note = test_content["list_page"].get("pricing_note", "")
            test_note = f"PUBLISHED TEST - {datetime.now().isoformat()}"
            test_content["list_page"]["pricing_note"] = test_note
            
            # Save draft first
            draft_response = self.session.put(f"{API_BASE}/admin/public-site/services/draft", json={
                "content": test_content
            })
            
            if draft_response.status_code != 200:
                self.log_test("POST Services Publish", False, "Could not save draft for publish test")
                return False
            
            # Now publish
            response = self.session.post(f"{API_BASE}/admin/public-site/services/publish")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify the draft content was moved to published
                published_note = data.get("published", {}).get("list_page", {}).get("pricing_note", "")
                if published_note == test_note:
                    self.log_test(
                        "POST Services Publish", 
                        True, 
                        f"Successfully published services draft. Test content now in published state."
                    )
                    
                    # Restore original content
                    test_content["list_page"]["pricing_note"] = original_note
                    self.session.put(f"{API_BASE}/admin/public-site/services/draft", json={
                        "content": test_content
                    })
                    self.session.post(f"{API_BASE}/admin/public-site/services/publish")
                    
                    return True
                else:
                    self.log_test(
                        "POST Services Publish", 
                        False, 
                        f"Draft content not published correctly. Expected: {test_note}, Got: {published_note}"
                    )
                    return False
            else:
                self.log_test(
                    "POST Services Publish", 
                    False, 
                    f"HTTP {response.status_code}", 
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("POST Services Publish", False, error=e)
            return False

    def test_post_services_rollback(self):
        """Test 5: POST /api/admin/public-site/services/rollback restores the previous published snapshot"""
        try:
            # First get current state to understand what we're working with
            get_response = self.session.get(f"{API_BASE}/admin/public-site/services")
            if get_response.status_code != 200:
                self.log_test("POST Services Rollback", False, "Could not get current content for test")
                return False
            
            current_data = get_response.json()
            original_published = current_data.get("published", {})
            
            # Make and publish a change so we have something to rollback
            draft_content = current_data.get("draft", {})
            test_content = draft_content.copy()
            if "list_page" not in test_content:
                test_content["list_page"] = {}
            
            test_note = f"ROLLBACK TEST - {datetime.now().isoformat()}"
            test_content["list_page"]["pricing_note"] = test_note
            
            # Save and publish the test change
            self.session.put(f"{API_BASE}/admin/public-site/services/draft", json={
                "content": test_content
            })
            self.session.post(f"{API_BASE}/admin/public-site/services/publish")
            
            # Now test rollback
            response = self.session.post(f"{API_BASE}/admin/public-site/services/rollback")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify rollback worked - should not have our test content
                published_note = data.get("published", {}).get("list_page", {}).get("pricing_note", "")
                if published_note != test_note:
                    self.log_test(
                        "POST Services Rollback", 
                        True, 
                        f"Successfully rolled back services page. Test content removed from published state."
                    )
                    return True
                else:
                    self.log_test(
                        "POST Services Rollback", 
                        False, 
                        f"Rollback failed. Test content still present: {published_note}"
                    )
                    return False
            else:
                self.log_test(
                    "POST Services Rollback", 
                    False, 
                    f"HTTP {response.status_code}", 
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("POST Services Rollback", False, error=e)
            return False

    def test_get_public_services(self):
        """Test 6: GET /api/public-site/services returns the published services-page content for public rendering"""
        try:
            # Use a new session without auth headers for public endpoint
            public_session = requests.Session()
            response = public_session.get(f"{API_BASE}/public-site/services")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify public response structure
                required_fields = ["page", "content", "updated_at"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test(
                        "GET Public Services", 
                        False, 
                        f"Missing required fields: {missing_fields}"
                    )
                    return False
                
                # Verify it's services page
                if data.get("page") != "services":
                    self.log_test(
                        "GET Public Services", 
                        False, 
                        f"Expected page='services', got '{data.get('page')}'"
                    )
                    return False
                
                # Verify content has services-specific sections
                content = data.get("content", {})
                services_sections = ["list_page", "detail_defaults", "service_overrides"]
                found_sections = [section for section in services_sections if section in content]
                
                self.log_test(
                    "GET Public Services", 
                    True, 
                    f"Public services page returned with {len(found_sections)}/{len(services_sections)} expected sections: {found_sections}"
                )
                return True
                
            else:
                self.log_test(
                    "GET Public Services", 
                    False, 
                    f"HTTP {response.status_code}", 
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("GET Public Services", False, error=e)
            return False

    def test_no_objectid_serialization_issues(self):
        """Test 7: No ObjectId serialization issue or 500s"""
        try:
            endpoints_to_test = [
                ("GET /api/admin/public-site/services", "GET", f"{API_BASE}/admin/public-site/services"),
                ("GET /api/public-site/services", "GET", f"{API_BASE}/public-site/services"),
            ]
            
            issues_found = []
            
            for endpoint_name, method, url in endpoints_to_test:
                try:
                    if method == "GET":
                        if "admin" in url:
                            response = self.session.get(url)
                        else:
                            # Use public session for public endpoints
                            public_session = requests.Session()
                            response = public_session.get(url)
                    
                    # Check for 500 errors
                    if response.status_code == 500:
                        issues_found.append(f"{endpoint_name}: HTTP 500 error")
                        continue
                    
                    # Check for ObjectId serialization issues in response
                    if response.status_code == 200:
                        try:
                            data = response.json()
                            response_text = json.dumps(data)
                            if "ObjectId" in response_text:
                                issues_found.append(f"{endpoint_name}: ObjectId found in JSON response")
                        except json.JSONDecodeError:
                            issues_found.append(f"{endpoint_name}: Invalid JSON response")
                    
                except Exception as e:
                    issues_found.append(f"{endpoint_name}: Exception - {str(e)}")
            
            if issues_found:
                self.log_test(
                    "ObjectId Serialization Check", 
                    False, 
                    f"Issues found: {'; '.join(issues_found)}"
                )
                return False
            else:
                self.log_test(
                    "ObjectId Serialization Check", 
                    True, 
                    f"No ObjectId serialization issues or 500 errors detected across {len(endpoints_to_test)} endpoints"
                )
                return True
                
        except Exception as e:
            self.log_test("ObjectId Serialization Check", False, error=e)
            return False

    def run_all_tests(self):
        """Run all backend verification tests"""
        print("=" * 80)
        print("SWAVE Public Site CMS - Services Pages Extension Backend Verification")
        print("=" * 80)
        print()
        
        # Test 1: Admin login
        if not self.admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        # Test 2-7: Services Pages APIs
        tests = [
            self.test_get_services_content,
            self.test_put_services_draft,
            self.test_post_services_publish,
            self.test_post_services_rollback,
            self.test_get_public_services,
            self.test_no_objectid_serialization_issues,
        ]
        
        for test in tests:
            test()
        
        # Summary
        print("=" * 80)
        print("TEST SUMMARY")
        print("=" * 80)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        print()
        
        # List failed tests
        failed_tests = [result for result in self.test_results if not result["success"]]
        if failed_tests:
            print("FAILED TESTS:")
            for result in failed_tests:
                print(f"  ❌ {result['test']}: {result.get('details', result.get('error', 'Unknown error'))}")
        else:
            print("🎉 ALL TESTS PASSED!")
        
        print()
        return passed == total

if __name__ == "__main__":
    tester = ServicesPagesBackendTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)