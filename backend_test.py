#!/usr/bin/env python3
"""
SWAVE Admin Approvals Preview API Sanity Check
Testing the backend APIs that support the admin Approvals preview screen.
"""

import requests
import json
import sys
import os
from datetime import datetime
from typing import Dict, Any, List

# Get backend URL from environment
BACKEND_URL = os.getenv('REACT_APP_BACKEND_URL', 'https://first-login-flow-3.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class AdminApprovalsAPITester:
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
        """Test 1: Admin login and obtain auth token"""
        try:
            response = self.session.post(f"{API_BASE}/auth/login", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            })
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data:
                    self.admin_token = data["access_token"]
                    self.session.headers.update({
                        "Authorization": f"Bearer {self.admin_token}"
                    })
                    self.log_test(
                        "Admin Login", 
                        True, 
                        f"Successfully authenticated as {ADMIN_EMAIL}"
                    )
                    return True
                else:
                    self.log_test(
                        "Admin Login", 
                        False, 
                        "Login response missing access_token",
                        f"Response: {data}"
                    )
                    return False
            else:
                self.log_test(
                    "Admin Login", 
                    False, 
                    f"Login failed with status {response.status_code}",
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("Admin Login", False, "Exception during login", e)
            return False

    def test_admin_content_endpoint(self):
        """Test 2: Call the admin content endpoint used by the dashboard"""
        try:
            response = self.session.get(f"{API_BASE}/admin/content")
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if response has the expected structure
                if not isinstance(data, (list, dict)):
                    self.log_test(
                        "Admin Content Endpoint", 
                        False, 
                        f"Unexpected response format: {type(data)}"
                    )
                    return False
                
                # If it's a dict, look for items array or similar
                items = data
                if isinstance(data, dict):
                    if "items" in data:
                        items = data["items"]
                    elif "content" in data:
                        items = data["content"]
                    elif "posts" in data:
                        items = data["posts"]
                    else:
                        # Try to find any array in the response
                        for key, value in data.items():
                            if isinstance(value, list):
                                items = value
                                break
                
                if not isinstance(items, list):
                    self.log_test(
                        "Admin Content Endpoint", 
                        False, 
                        "No content items array found in response"
                    )
                    return False
                
                # Check for pending-review items
                pending_items = []
                for item in items:
                    if isinstance(item, dict):
                        status = item.get("status", "").lower()
                        if "pending" in status or "review" in status or status == "draft":
                            pending_items.append(item)
                
                self.log_test(
                    "Admin Content Endpoint", 
                    True, 
                    f"Found {len(items)} total items, {len(pending_items)} pending review"
                )
                
                # Validate required fields for preview modal
                return self.validate_preview_modal_fields(pending_items)
                
            else:
                self.log_test(
                    "Admin Content Endpoint", 
                    False, 
                    f"Request failed with status {response.status_code}",
                    response.text
                )
                return False
                
        except Exception as e:
            self.log_test("Admin Content Endpoint", False, "Exception during request", e)
            return False

    def validate_preview_modal_fields(self, items: List[Dict[str, Any]]):
        """Test 3: Validate that pending items have required fields for preview modal"""
        if not items:
            self.log_test(
                "Preview Modal Fields Validation", 
                True, 
                "No pending items to validate (this is acceptable)"
            )
            return True
        
        required_fields = ["id"]
        recommended_fields = ["title", "content", "status", "platform", "client_id", "client_name"]
        optional_fields = ["media_urls", "canva_preview_link"]
        
        issues = []
        field_coverage = {}
        
        for field in required_fields + recommended_fields + optional_fields:
            field_coverage[field] = 0
        
        sample_items = items[:5]  # Check first 5 items
        for i, item in enumerate(sample_items):
            # Check required fields
            for field in required_fields:
                if field in item and item[field] is not None:
                    field_coverage[field] += 1
                else:
                    issues.append(f"Item {i+1}: Missing required field '{field}'")
            
            # Check recommended fields
            for field in recommended_fields:
                if field in item and item[field] is not None:
                    field_coverage[field] += 1
            
            # Check optional fields
            for field in optional_fields:
                if field in item and item[field] is not None:
                    field_coverage[field] += 1
        
        # Report field coverage
        coverage_report = []
        for field, count in field_coverage.items():
            percentage = (count / len(sample_items)) * 100 if sample_items else 0
            field_type = "required" if field in required_fields else "recommended" if field in recommended_fields else "optional"
            coverage_report.append(f"{field} ({field_type}): {count}/{len(sample_items)} items ({percentage:.0f}%)")
        
        # Check for critical contract issues
        critical_issues = []
        for field in required_fields:
            if field_coverage[field] == 0:
                critical_issues.append(f"CRITICAL: No items have required field '{field}'")
        
        if critical_issues:
            self.log_test(
                "Preview Modal Fields Validation", 
                False, 
                f"Critical contract issues found:\n    " + "\n    ".join(critical_issues) + 
                f"\n  Field coverage:\n    " + "\n    ".join(coverage_report)
            )
            return False
        elif issues:
            self.log_test(
                "Preview Modal Fields Validation", 
                False, 
                f"Field coverage issues found:\n    " + "\n    ".join(issues) + 
                f"\n  Field coverage:\n    " + "\n    ".join(coverage_report)
            )
            return False
        else:
            self.log_test(
                "Preview Modal Fields Validation", 
                True, 
                f"All required fields present. Field coverage:\n    " + "\n    ".join(coverage_report)
            )
            return True

    def run_sanity_check(self):
        """Run the complete sanity check"""
        print("🔍 SWAVE Admin Approvals Preview API Sanity Check")
        print("=" * 60)
        print(f"Base URL: {BACKEND_URL}")
        print(f"Admin Credentials: {ADMIN_EMAIL}")
        print()
        
        # Step 1: Login and obtain auth token
        if not self.admin_login():
            print("❌ Cannot proceed without authentication")
            return False
        
        # Step 2: Test admin content endpoint
        if not self.test_admin_content_endpoint():
            print("❌ Admin content endpoint issues detected")
            return False
        
        print("✅ All sanity checks passed!")
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        for result in self.test_results:
            print(f"{result['status']}: {result['test']}")
        
        print(f"\nResults: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed - Admin Approvals Preview API is working correctly!")
        else:
            print("⚠️  Some tests failed - Issues detected that may break the preview modal")

def main():
    tester = AdminApprovalsAPITester()
    
    try:
        success = tester.run_sanity_check()
        tester.print_summary()
        
        if not success:
            sys.exit(1)
            
    except KeyboardInterrupt:
        print("\n\n⚠️  Test interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ Unexpected error: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()