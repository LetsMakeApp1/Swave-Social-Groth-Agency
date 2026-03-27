#!/usr/bin/env python3
"""
SWAVE Leads Backend API Testing
Tests all admin leads endpoints with real API calls
"""

import requests
import json
import uuid
from datetime import datetime
import time

# Configuration
BASE_URL = "https://lead-intake-1.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class SWAVELeadsAPITester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_lead_id = None
        self.test_results = []
        
    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        if response_data:
            result["response_data"] = response_data
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_admin_login(self):
        """Test 1: POST /api/auth/login for admin authentication"""
        try:
            response = self.session.post(
                f"{BASE_URL}/auth/login",
                json={
                    "email": ADMIN_EMAIL,
                    "password": ADMIN_PASSWORD
                },
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and data.get("user", {}).get("is_admin"):
                    self.admin_token = data["access_token"]
                    self.session.headers.update({"Authorization": f"Bearer {self.admin_token}"})
                    self.log_test(
                        "Admin Login", 
                        True, 
                        f"Admin authenticated successfully. User: {data.get('user', {}).get('email')}",
                        {"user_role": data.get("user", {}).get("role"), "is_admin": data.get("user", {}).get("is_admin")}
                    )
                    return True
                else:
                    self.log_test("Admin Login", False, "Login successful but user is not admin")
                    return False
            else:
                self.log_test("Admin Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Admin Login", False, f"Exception: {str(e)}")
            return False
    
    def test_leads_stats(self):
        """Test 2: GET /api/admin/leads/stats"""
        try:
            response = self.session.get(f"{BASE_URL}/admin/leads/stats")
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["new_7d", "hot", "unassigned", "conversion_rate", "total", "score_formula"]
                
                missing_fields = [field for field in required_fields if field not in data]
                if not missing_fields:
                    self.log_test(
                        "Leads Stats", 
                        True, 
                        f"All required fields present. Total leads: {data.get('total')}, Hot: {data.get('hot')}, New (7d): {data.get('new_7d')}",
                        data
                    )
                    return True
                else:
                    self.log_test("Leads Stats", False, f"Missing fields: {missing_fields}")
                    return False
            else:
                self.log_test("Leads Stats", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Leads Stats", False, f"Exception: {str(e)}")
            return False
    
    def test_get_all_leads(self):
        """Test 3: GET /api/admin/leads"""
        try:
            response = self.session.get(f"{BASE_URL}/admin/leads")
            
            if response.status_code == 200:
                data = response.json()
                if "leads" in data and "score_formula" in data:
                    leads_count = len(data["leads"])
                    formula = data["score_formula"]
                    
                    # Check if leads have required enrichment fields
                    if leads_count > 0:
                        sample_lead = data["leads"][0]
                        required_fields = ["id", "email", "lead_score", "lead_score_label", "lead_score_breakdown", "lead_score_formula"]
                        missing_fields = [field for field in required_fields if field not in sample_lead]
                        
                        if not missing_fields:
                            self.log_test(
                                "Get All Leads", 
                                True, 
                                f"Retrieved {leads_count} leads with proper enrichment. Formula: {formula}",
                                {"leads_count": leads_count, "sample_lead_score": sample_lead.get("lead_score")}
                            )
                        else:
                            self.log_test("Get All Leads", False, f"Leads missing enrichment fields: {missing_fields}")
                            return False
                    else:
                        self.log_test("Get All Leads", True, "No leads found but API working correctly")
                    
                    return True
                else:
                    self.log_test("Get All Leads", False, "Response missing 'leads' or 'score_formula' field")
                    return False
            else:
                self.log_test("Get All Leads", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get All Leads", False, f"Exception: {str(e)}")
            return False
    
    def test_create_manual_lead(self):
        """Test 4: POST /api/admin/leads - Create manual lead"""
        try:
            # Generate unique test data
            test_email = f"test.lead.{uuid.uuid4().hex[:8]}@example.com"
            test_name = f"Test Lead {uuid.uuid4().hex[:6]}"
            test_business = f"Test Business {uuid.uuid4().hex[:6]}"
            
            lead_data = {
                "contact_name": test_name,
                "email": test_email,
                "business_name": test_business,
                "phone": "+1234567890",
                "source": "manual",
                "notes": "Test lead created by automated testing"
            }
            
            response = self.session.post(
                f"{BASE_URL}/admin/leads",
                json=lead_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "created" and "lead_id" in data:
                    self.test_lead_id = data["lead_id"]
                    self.log_test(
                        "Create Manual Lead", 
                        True, 
                        f"Lead created successfully. ID: {self.test_lead_id}, Email: {test_email}",
                        {"lead_id": self.test_lead_id, "email": test_email}
                    )
                    return True
                else:
                    self.log_test("Create Manual Lead", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("Create Manual Lead", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Create Manual Lead", False, f"Exception: {str(e)}")
            return False
    
    def test_get_lead_detail(self):
        """Test 5: GET /api/admin/leads/{lead_id} - Get enriched lead detail"""
        if not self.test_lead_id:
            self.log_test("Get Lead Detail", False, "No test lead ID available (create lead test failed)")
            return False
            
        try:
            response = self.session.get(f"{BASE_URL}/admin/leads/{self.test_lead_id}")
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["id", "email", "lead_score", "lead_score_formula", "lead_score_breakdown"]
                
                missing_fields = [field for field in required_fields if field not in data]
                if not missing_fields:
                    breakdown = data.get("lead_score_breakdown", {})
                    formula = data.get("lead_score_formula", "")
                    score = data.get("lead_score", 0)
                    
                    self.log_test(
                        "Get Lead Detail", 
                        True, 
                        f"Lead detail retrieved with enrichment. Score: {score}, Formula: {formula}",
                        {"lead_score": score, "breakdown": breakdown, "formula": formula}
                    )
                    return True
                else:
                    self.log_test("Get Lead Detail", False, f"Missing enrichment fields: {missing_fields}")
                    return False
            else:
                self.log_test("Get Lead Detail", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Lead Detail", False, f"Exception: {str(e)}")
            return False
    
    def test_update_lead(self):
        """Test 6: PUT /api/admin/leads/{lead_id} - Update lead status/notes"""
        if not self.test_lead_id:
            self.log_test("Update Lead", False, "No test lead ID available (create lead test failed)")
            return False
            
        try:
            update_data = {
                "status": "contacted",
                "notes": "Updated by automated testing - lead contacted"
            }
            
            response = self.session.put(
                f"{BASE_URL}/admin/leads/{self.test_lead_id}",
                json=update_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "updated" and data.get("lead_id") == self.test_lead_id:
                    self.log_test(
                        "Update Lead", 
                        True, 
                        f"Lead updated successfully. Status changed to 'contacted'",
                        {"lead_id": self.test_lead_id, "new_status": "contacted"}
                    )
                    return True
                else:
                    self.log_test("Update Lead", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("Update Lead", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Update Lead", False, f"Exception: {str(e)}")
            return False
    
    def test_convert_lead(self):
        """Test 7: POST /api/admin/leads/{lead_id}/convert - Convert lead to client"""
        if not self.test_lead_id:
            self.log_test("Convert Lead", False, "No test lead ID available (create lead test failed)")
            return False
            
        try:
            convert_data = {
                "tier": "starter",
                "assigned_services": ["social_media_management", "content_creation"],
                "skip_onboarding": True,
                "notes": "Test conversion by automated testing"
            }
            
            response = self.session.post(
                f"{BASE_URL}/admin/leads/{self.test_lead_id}/convert",
                json=convert_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") in ["converted", "already_client"] and "client_id" in data:
                    client_id = data.get("client_id")
                    temp_password = data.get("temp_password", "N/A")
                    
                    self.log_test(
                        "Convert Lead", 
                        True, 
                        f"Lead converted successfully. Client ID: {client_id}, Status: {data.get('status')}",
                        {"client_id": client_id, "conversion_status": data.get("status")}
                    )
                    return True
                else:
                    self.log_test("Convert Lead", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("Convert Lead", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Convert Lead", False, f"Exception: {str(e)}")
            return False
    
    def test_auth_protection(self):
        """Test 8: Verify auth protection on leads endpoints"""
        try:
            # Test without auth token
            unauth_session = requests.Session()
            
            endpoints_to_test = [
                "/admin/leads/stats",
                "/admin/leads",
                f"/admin/leads/{self.test_lead_id or 'test-id'}"
            ]
            
            auth_protected = True
            failed_endpoints = []
            
            for endpoint in endpoints_to_test:
                response = unauth_session.get(f"{BASE_URL}{endpoint}")
                if response.status_code != 401 and response.status_code != 403:
                    auth_protected = False
                    failed_endpoints.append(f"{endpoint} (returned {response.status_code})")
            
            if auth_protected:
                self.log_test(
                    "Auth Protection", 
                    True, 
                    "All leads endpoints properly protected with authentication",
                    {"tested_endpoints": len(endpoints_to_test)}
                )
                return True
            else:
                self.log_test("Auth Protection", False, f"Unprotected endpoints: {failed_endpoints}")
                return False
                
        except Exception as e:
            self.log_test("Auth Protection", False, f"Exception: {str(e)}")
            return False
    
    def cleanup_test_data(self):
        """Test 9: Clean up test data if possible"""
        if not self.test_lead_id:
            self.log_test("Cleanup", True, "No test data to clean up")
            return True
            
        try:
            # Try to delete the test lead
            response = self.session.delete(f"{BASE_URL}/admin/leads/{self.test_lead_id}")
            
            if response.status_code == 200:
                self.log_test(
                    "Cleanup", 
                    True, 
                    f"Test lead {self.test_lead_id} deleted successfully"
                )
                return True
            elif response.status_code == 404:
                self.log_test(
                    "Cleanup", 
                    True, 
                    f"Test lead {self.test_lead_id} not found (may have been converted)"
                )
                return True
            else:
                self.log_test("Cleanup", False, f"Failed to delete test lead: HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Cleanup", False, f"Exception during cleanup: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting SWAVE Leads Backend API Tests")
        print("=" * 60)
        
        # Test sequence
        tests = [
            self.test_admin_login,
            self.test_leads_stats,
            self.test_get_all_leads,
            self.test_create_manual_lead,
            self.test_get_lead_detail,
            self.test_update_lead,
            self.test_convert_lead,
            self.test_auth_protection,
            self.cleanup_test_data
        ]
        
        passed = 0
        total = len(tests)
        
        for test in tests:
            try:
                if test():
                    passed += 1
                time.sleep(0.5)  # Small delay between tests
            except Exception as e:
                print(f"❌ CRITICAL ERROR in {test.__name__}: {str(e)}")
        
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed! Backend API is working correctly.")
        else:
            print(f"⚠️  {total - passed} test(s) failed. See details above.")
        
        return passed, total, self.test_results

def main():
    """Main test execution"""
    tester = SWAVELeadsAPITester()
    passed, total, results = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "passed": passed,
                "total": total,
                "success_rate": f"{(passed/total)*100:.1f}%"
            },
            "test_results": results,
            "timestamp": datetime.now().isoformat()
        }, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)