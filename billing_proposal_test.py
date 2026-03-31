#!/usr/bin/env python3
"""
SWAVE Billing/Proposal Workflow Backend Testing Suite
Tests the billing and proposal workflow functionality including:
1. Admin authentication
2. Rate card for invoice catalog
3. Admin invoice management (GET, POST)
4. Proposal management (GET, PUT)
5. Proposal-invoice linking
6. No ObjectId serialization issues
"""

import requests
import json
import sys
import os
from datetime import datetime, timedelta

# Configuration
BASE_URL = "https://meta-integration-6.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

# Test proposal ID from review request
TEST_PROPOSAL_ID = "64e73c58-32ab-4b7c-b05c-33ccf1420e47"

class BillingProposalTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        self.created_invoice_id = None
        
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
    
    def test_get_rate_card_for_invoice_catalog(self):
        """Test 2: GET /api/rate-card/ returns current rate card for frontend invoice catalog"""
        try:
            response = self.session.get(f"{API_BASE}/rate-card/")
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify structure for invoice catalog usage
                required_fields = ["services", "tiers", "currency"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("GET Rate Card for Invoice Catalog", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Verify services have pricing info for invoices
                services = data.get("services", [])
                if not services:
                    self.log_test("GET Rate Card for Invoice Catalog", False, "No services found")
                    return False
                
                # Check services have required fields for invoice line items
                first_service = services[0]
                invoice_required_fields = ["id", "service_name", "price_range_ec", "service_category"]
                missing_invoice_fields = [field for field in invoice_required_fields if field not in first_service]
                
                if missing_invoice_fields:
                    self.log_test("GET Rate Card for Invoice Catalog", False, 
                        f"Services missing invoice fields: {missing_invoice_fields}")
                    return False
                
                self.log_test("GET Rate Card for Invoice Catalog", True, 
                    f"Rate card ready for invoice catalog: {len(services)} services, {len(data.get('tiers', {}))} tiers, currency: {data.get('currency')}")
                return True
                
            else:
                self.log_test("GET Rate Card for Invoice Catalog", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Rate Card for Invoice Catalog", False, error=e)
            return False
    
    def test_get_admin_invoices(self):
        """Test 3: GET /api/admin/invoices works for invoice viewing"""
        try:
            response = self.session.get(f"{API_BASE}/admin/invoices")
            
            if response.status_code == 200:
                data = response.json()
                
                # Should return invoices array
                if "invoices" not in data:
                    self.log_test("GET Admin Invoices", False, "Response missing 'invoices' field")
                    return False
                
                invoices = data["invoices"]
                self.log_test("GET Admin Invoices", True, f"Successfully retrieved {len(invoices)} invoices")
                return True
                
            else:
                self.log_test("GET Admin Invoices", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Admin Invoices", False, error=e)
            return False
    
    def test_post_admin_invoices_with_line_items(self):
        """Test 4: POST /api/admin/invoices works with line_items payloads for proposal conversion"""
        try:
            # Create test invoice with line items (as used in proposal conversion)
            invoice_payload = {
                "client_id": "726f41bb-475f-4ec0-8b09-b4ee58d3b5f3",  # Using real client ID
                "amount": 500.00,
                "currency": "XCD",
                "description": "Test Invoice from Proposal Conversion",
                "type": "project",
                "due_date": (datetime.now() + timedelta(days=30)).isoformat(),
                "line_items": [
                    {
                        "service_id": "social_management",
                        "service_name": "Social Media Management",
                        "quantity": 1,
                        "unit_price": 300.00,
                        "total": 300.00,
                        "description": "Monthly social media management"
                    },
                    {
                        "service_id": "content_creation",
                        "service_name": "Content Creation",
                        "quantity": 1,
                        "unit_price": 200.00,
                        "total": 200.00,
                        "description": "Custom content creation package"
                    }
                ]
            }
            
            response = self.session.post(f"{API_BASE}/admin/invoices", json=invoice_payload)
            
            if response.status_code == 200 or response.status_code == 201:
                data = response.json()
                
                # Should return invoice_id or similar
                if "invoice_id" in data or "id" in data:
                    self.created_invoice_id = data.get("invoice_id") or data.get("id")
                    self.log_test("POST Admin Invoices with Line Items", True, 
                        f"Successfully created invoice with line items. Invoice ID: {self.created_invoice_id}")
                    return True
                else:
                    self.log_test("POST Admin Invoices with Line Items", False, 
                        f"Invoice created but no ID returned: {data}")
                    return False
                
            else:
                self.log_test("POST Admin Invoices with Line Items", False, 
                    f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("POST Admin Invoices with Line Items", False, error=e)
            return False
    
    def test_get_admin_invoice_by_id(self):
        """Test 5: GET /api/admin/invoices/{invoice_id} works for invoice viewing"""
        try:
            if not self.created_invoice_id:
                self.log_test("GET Admin Invoice by ID", False, "No invoice ID available from previous test")
                return False
            
            response = self.session.get(f"{API_BASE}/admin/invoices/{self.created_invoice_id}")
            
            if response.status_code == 200:
                data = response.json()
                
                # Should return invoice details
                if "id" in data or "invoice_id" in data:
                    invoice_id = data.get("id") or data.get("invoice_id")
                    line_items = data.get("line_items", [])
                    self.log_test("GET Admin Invoice by ID", True, 
                        f"Successfully retrieved invoice {invoice_id} with {len(line_items)} line items")
                    return True
                else:
                    self.log_test("GET Admin Invoice by ID", False, "Invoice data missing ID field")
                    return False
                
            else:
                self.log_test("GET Admin Invoice by ID", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Admin Invoice by ID", False, error=e)
            return False
    
    def test_get_proposals(self):
        """Test 6: GET /api/proposals works for admin proposal list refresh"""
        try:
            response = self.session.get(f"{API_BASE}/proposals/")
            
            if response.status_code == 200:
                data = response.json()
                
                # Should return proposals array
                if "proposals" not in data:
                    self.log_test("GET Proposals", False, "Response missing 'proposals' field")
                    return False
                
                proposals = data["proposals"]
                status_counts = data.get("status_counts", {})
                self.log_test("GET Proposals", True, 
                    f"Successfully retrieved {len(proposals)} proposals. Status counts: {status_counts}")
                return True
                
            else:
                self.log_test("GET Proposals", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Proposals", False, error=e)
            return False
    
    def test_get_proposal_by_id(self):
        """Test 7: GET /api/proposals/{proposal_id} works for admin proposal detail refresh"""
        try:
            response = self.session.get(f"{API_BASE}/proposals/{TEST_PROPOSAL_ID}")
            
            if response.status_code == 200:
                data = response.json()
                
                # Should return proposal details
                required_fields = ["id", "name", "email", "business_name", "description", "status"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("GET Proposal by ID", False, f"Missing fields: {missing_fields}")
                    return False
                
                self.log_test("GET Proposal by ID", True, 
                    f"Successfully retrieved proposal {data.get('id')}: {data.get('business_name')} ({data.get('status')})")
                return True
                
            else:
                self.log_test("GET Proposal by ID", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET Proposal by ID", False, error=e)
            return False
    
    def test_put_proposal_link_invoice(self):
        """Test 8: PUT /api/proposals/{proposal_id}/link-invoice works to attach invoice to proposal"""
        try:
            if not self.created_invoice_id:
                self.log_test("PUT Proposal Link Invoice", False, "No invoice ID available for linking")
                return False
            
            # Link the created invoice to the test proposal
            response = self.session.put(
                f"{API_BASE}/proposals/{TEST_PROPOSAL_ID}/link-invoice",
                params={"invoice_id": self.created_invoice_id}
            )
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get("status") == "linked":
                    self.log_test("PUT Proposal Link Invoice", True, 
                        f"Successfully linked invoice {self.created_invoice_id} to proposal {TEST_PROPOSAL_ID}")
                    return True
                else:
                    self.log_test("PUT Proposal Link Invoice", False, f"Unexpected response: {data}")
                    return False
                
            else:
                self.log_test("PUT Proposal Link Invoice", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("PUT Proposal Link Invoice", False, error=e)
            return False
    
    def test_no_objectid_serialization_billing_proposal(self):
        """Test 9: No ObjectId serialization or 500s in billing/proposal endpoints"""
        try:
            endpoints_to_test = [
                "/rate-card/",
                "/admin/invoices",
                "/proposals/",
                f"/proposals/{TEST_PROPOSAL_ID}"
            ]
            
            if self.created_invoice_id:
                endpoints_to_test.append(f"/admin/invoices/{self.created_invoice_id}")
            
            all_passed = True
            tested_endpoints = []
            
            for endpoint in endpoints_to_test:
                response = self.session.get(f"{API_BASE}{endpoint}")
                
                if response.status_code == 500:
                    self.log_test("No ObjectId Serialization in Billing/Proposal", False, f"500 error on {endpoint}")
                    all_passed = False
                    break
                
                if response.status_code == 200:
                    try:
                        data = response.json()
                        # Check if response is valid JSON and doesn't contain ObjectId strings
                        json_str = json.dumps(data)
                        if "ObjectId(" in json_str:
                            self.log_test("No ObjectId Serialization in Billing/Proposal", False, 
                                f"ObjectId found in {endpoint} response")
                            all_passed = False
                            break
                        tested_endpoints.append(endpoint)
                    except json.JSONDecodeError:
                        self.log_test("No ObjectId Serialization in Billing/Proposal", False, 
                            f"Invalid JSON response from {endpoint}")
                        all_passed = False
                        break
            
            if all_passed:
                self.log_test("No ObjectId Serialization in Billing/Proposal", True, 
                    f"All {len(tested_endpoints)} billing/proposal endpoints return valid JSON without ObjectId issues")
                return True
            else:
                return False
                
        except Exception as e:
            self.log_test("No ObjectId Serialization in Billing/Proposal", False, error=e)
            return False
    
    def run_all_tests(self):
        """Run all billing/proposal workflow tests"""
        print("🚀 Starting SWAVE Billing/Proposal Workflow Backend Testing Suite")
        print("=" * 70)
        print()
        
        # Test 1: Admin login
        if not self.test_admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        # Test 2-9: Billing/proposal functionality
        tests = [
            self.test_get_rate_card_for_invoice_catalog,
            self.test_get_admin_invoices,
            self.test_post_admin_invoices_with_line_items,
            self.test_get_admin_invoice_by_id,
            self.test_get_proposals,
            self.test_get_proposal_by_id,
            self.test_put_proposal_link_invoice,
            self.test_no_objectid_serialization_billing_proposal
        ]
        
        for test in tests:
            test()
        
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
            print("🎉 ALL TESTS PASSED! Billing/proposal workflow is working correctly.")
        else:
            print("⚠️  Some tests failed. Please review the issues above.")
            
        return passed == total

def main():
    """Main test runner"""
    tester = BillingProposalTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()