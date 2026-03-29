#!/usr/bin/env python3
"""
SWAVE Lead Conversion Backend Testing Suite
Tests the lead -> client conversion workflow including:
1. Admin authentication
2. Lead creation
3. Lead to client conversion
4. Client profile verification
5. Lead status updates
6. No ObjectId serialization issues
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

class LeadConversionTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        self.test_lead_id = None
        self.test_client_id = None
        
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
    
    def test_create_lead(self):
        """Test 2: POST /api/admin/leads creates a lead"""
        try:
            # Create a unique test lead
            test_email = f"test.lead.{datetime.now().strftime('%Y%m%d%H%M%S')}@example.com"
            lead_data = {
                "contact_name": "Test Lead User",
                "email": test_email,
                "business_name": "Test Business LLC",
                "phone": "+1-758-555-0123",
                "source": "manual",
                "notes": "Test lead for conversion workflow verification"
            }
            
            response = self.session.post(f"{API_BASE}/admin/leads", json=lead_data)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "created" and data.get("lead_id"):
                    self.test_lead_id = data["lead_id"]
                    self.log_test("Create Lead", True, 
                        f"Successfully created lead {self.test_lead_id} with email {test_email}")
                    return True
                else:
                    self.log_test("Create Lead", False, f"Unexpected response: {data}")
                    return False
            else:
                self.log_test("Create Lead", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Create Lead", False, error=e)
            return False
    
    def test_convert_lead_to_client(self):
        """Test 3: POST /api/admin/leads/{lead_id}/convert converts lead to client"""
        if not self.test_lead_id:
            self.log_test("Convert Lead to Client", False, "No test lead ID available")
            return False
            
        try:
            conversion_data = {
                "tier": "starter",
                "assigned_services": ["social_media_management", "content_creation"],
                "skip_onboarding": False,
                "notes": "Test conversion from lead to client"
            }
            
            response = self.session.post(
                f"{API_BASE}/admin/leads/{self.test_lead_id}/convert", 
                json=conversion_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "converted" and data.get("client_id"):
                    self.test_client_id = data["client_id"]
                    temp_password = data.get("temp_password", "")
                    self.log_test("Convert Lead to Client", True, 
                        f"Successfully converted lead {self.test_lead_id} to client {self.test_client_id}. "
                        f"Temp password provided: {'Yes' if temp_password else 'No'}")
                    return True
                else:
                    self.log_test("Convert Lead to Client", False, f"Unexpected response: {data}")
                    return False
            else:
                self.log_test("Convert Lead to Client", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Convert Lead to Client", False, error=e)
            return False
    
    def test_get_clients_includes_converted(self):
        """Test 4: GET /api/admin/clients includes converted client with correct tier"""
        if not self.test_client_id:
            self.log_test("Get Clients Includes Converted", False, "No test client ID available")
            return False
            
        try:
            response = self.session.get(f"{API_BASE}/admin/clients")
            
            if response.status_code == 200:
                data = response.json()
                clients = data.get("clients", [])
                
                # Find our converted client
                converted_client = None
                for client in clients:
                    if client.get("id") == self.test_client_id:
                        converted_client = client
                        break
                
                if converted_client:
                    tier = converted_client.get("tier")
                    if tier and tier != "null" and tier != "":
                        self.log_test("Get Clients Includes Converted", True, 
                            f"Found converted client {self.test_client_id} with tier '{tier}' (not blank/null)")
                        return True
                    else:
                        self.log_test("Get Clients Includes Converted", False, 
                            f"Client found but tier is blank/null: '{tier}'")
                        return False
                else:
                    self.log_test("Get Clients Includes Converted", False, 
                        f"Converted client {self.test_client_id} not found in clients list")
                    return False
            else:
                self.log_test("Get Clients Includes Converted", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Clients Includes Converted", False, error=e)
            return False
    
    def test_get_client_profile(self):
        """Test 5: GET /api/admin/clients/{client_id} returns created client profile correctly"""
        if not self.test_client_id:
            self.log_test("Get Client Profile", False, "No test client ID available")
            return False
            
        try:
            response = self.session.get(f"{API_BASE}/admin/clients/{self.test_client_id}")
            
            if response.status_code == 200:
                data = response.json()
                client = data.get("client", {})
                
                # Verify essential client fields
                required_fields = ["id", "email", "business_name", "tier", "role"]
                missing_fields = [field for field in required_fields if not client.get(field)]
                
                if missing_fields:
                    self.log_test("Get Client Profile", False, f"Missing required fields: {missing_fields}")
                    return False
                
                # Verify client data integrity
                if client.get("id") == self.test_client_id and client.get("role") == "client":
                    tier = client.get("tier")
                    business_name = client.get("business_name")
                    self.log_test("Get Client Profile", True, 
                        f"Client profile correct: ID={self.test_client_id}, tier='{tier}', "
                        f"business='{business_name}', role='{client.get('role')}'")
                    return True
                else:
                    self.log_test("Get Client Profile", False, 
                        f"Client data mismatch: expected ID {self.test_client_id}, got {client.get('id')}")
                    return False
            else:
                self.log_test("Get Client Profile", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Client Profile", False, error=e)
            return False
    
    def test_lead_shows_converted_status(self):
        """Test 6: GET /api/admin/leads/{lead_id} shows lead as converted and linked to client"""
        if not self.test_lead_id or not self.test_client_id:
            self.log_test("Lead Shows Converted Status", False, "Missing test lead or client ID")
            return False
            
        try:
            response = self.session.get(f"{API_BASE}/admin/leads/{self.test_lead_id}")
            
            if response.status_code == 200:
                data = response.json()
                
                # Check lead status
                status = data.get("status")
                converted_to_user_id = data.get("converted_to_user_id")
                
                if status == "converted":
                    if converted_to_user_id == self.test_client_id:
                        self.log_test("Lead Shows Converted Status", True, 
                            f"Lead {self.test_lead_id} correctly shows status='converted' and "
                            f"linked to client {self.test_client_id}")
                        return True
                    else:
                        self.log_test("Lead Shows Converted Status", False, 
                            f"Lead shows converted but wrong client link: expected {self.test_client_id}, "
                            f"got {converted_to_user_id}")
                        return False
                else:
                    self.log_test("Lead Shows Converted Status", False, 
                        f"Lead status is '{status}', expected 'converted'")
                    return False
            else:
                self.log_test("Lead Shows Converted Status", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Lead Shows Converted Status", False, error=e)
            return False
    
    def test_no_objectid_serialization(self):
        """Test 7: No ObjectId serialization or 500 errors"""
        try:
            endpoints_to_test = [
                "/admin/leads",
                "/admin/clients",
                f"/admin/leads/{self.test_lead_id}" if self.test_lead_id else None,
                f"/admin/clients/{self.test_client_id}" if self.test_client_id else None
            ]
            
            # Filter out None endpoints
            endpoints_to_test = [ep for ep in endpoints_to_test if ep]
            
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
    
    def test_existing_converted_lead(self):
        """Test 8: Verify existing converted lead mentioned in review request"""
        try:
            # Check for the existing converted lead mentioned in the review
            existing_email = "lead.agent.a22d8b@example.com"
            
            # First check if this lead exists
            response = self.session.get(f"{API_BASE}/admin/leads")
            
            if response.status_code == 200:
                data = response.json()
                leads = data.get("leads", [])
                
                existing_lead = None
                for lead in leads:
                    if lead.get("email") == existing_email:
                        existing_lead = lead
                        break
                
                if existing_lead:
                    status = existing_lead.get("status")
                    converted_to_user_id = existing_lead.get("converted_to_user_id")
                    
                    if status == "converted" and converted_to_user_id:
                        # Verify the client exists
                        client_response = self.session.get(f"{API_BASE}/admin/clients/{converted_to_user_id}")
                        if client_response.status_code == 200:
                            client_data = client_response.json()
                            client = client_data.get("client", {})
                            tier = client.get("tier")
                            
                            self.log_test("Existing Converted Lead", True, 
                                f"Found existing converted lead {existing_email} -> client {converted_to_user_id} "
                                f"with tier '{tier}'")
                            return True
                        else:
                            self.log_test("Existing Converted Lead", False, 
                                f"Lead shows converted but client {converted_to_user_id} not found")
                            return False
                    else:
                        self.log_test("Existing Converted Lead", False, 
                            f"Lead {existing_email} found but status='{status}', not converted")
                        return False
                else:
                    self.log_test("Existing Converted Lead", False, 
                        f"Existing lead {existing_email} not found")
                    return False
            else:
                self.log_test("Existing Converted Lead", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Existing Converted Lead", False, error=e)
            return False
    
    def cleanup_test_data(self):
        """Cleanup: Remove test lead and client data"""
        try:
            cleanup_results = []
            
            # Delete test client if created
            if self.test_client_id:
                try:
                    response = self.session.delete(f"{API_BASE}/admin/clients/{self.test_client_id}")
                    if response.status_code == 200:
                        cleanup_results.append(f"✓ Deleted test client {self.test_client_id}")
                    else:
                        cleanup_results.append(f"⚠ Could not delete test client: {response.status_code}")
                except Exception as e:
                    cleanup_results.append(f"⚠ Error deleting test client: {e}")
            
            # Delete test lead if created
            if self.test_lead_id:
                try:
                    response = self.session.delete(f"{API_BASE}/admin/leads/{self.test_lead_id}")
                    if response.status_code == 200:
                        cleanup_results.append(f"✓ Deleted test lead {self.test_lead_id}")
                    else:
                        cleanup_results.append(f"⚠ Could not delete test lead: {response.status_code}")
                except Exception as e:
                    cleanup_results.append(f"⚠ Error deleting test lead: {e}")
            
            if cleanup_results:
                self.log_test("Cleanup Test Data", True, "; ".join(cleanup_results))
            else:
                self.log_test("Cleanup Test Data", True, "No test data to cleanup")
                
            return True
                
        except Exception as e:
            self.log_test("Cleanup Test Data", False, error=e)
            return False
    
    def run_all_tests(self):
        """Run all lead conversion tests"""
        print("🚀 Starting SWAVE Lead Conversion Backend Testing Suite")
        print("=" * 70)
        print()
        
        # Test 1: Admin login
        if not self.test_admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        # Test 2-8: Lead conversion workflow
        tests = [
            self.test_create_lead,
            self.test_convert_lead_to_client,
            self.test_get_clients_includes_converted,
            self.test_get_client_profile,
            self.test_lead_shows_converted_status,
            self.test_no_objectid_serialization,
            self.test_existing_converted_lead
        ]
        
        for test in tests:
            test()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Summary
        print("=" * 70)
        print("📊 TEST SUMMARY")
        print("=" * 70)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        print()
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! Lead conversion workflow is working correctly.")
        else:
            print("⚠️  Some tests failed. Please review the issues above.")
            
        return passed == total

def main():
    """Main test runner"""
    tester = LeadConversionTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()