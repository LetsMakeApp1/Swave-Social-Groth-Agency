#!/usr/bin/env python3
"""
SWAVE Auth Verification Test
Quick backend verification for login/dashboard crash fix
Tests only the auth endpoints as requested
"""

import requests
import json
from datetime import datetime

# Configuration
BASE_URL = "https://meta-integration-6.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class AuthVerificationTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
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
        
    def test_login_endpoint(self):
        """Test 1: POST /api/auth/login returns valid token"""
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
                if "access_token" in data and data.get("user", {}).get("email"):
                    self.admin_token = data["access_token"]
                    user_email = data.get("user", {}).get("email")
                    is_admin = data.get("user", {}).get("is_admin", False)
                    
                    self.log_test(
                        "POST /api/auth/login", 
                        True, 
                        f"Login successful. Token received for user: {user_email}, Admin: {is_admin}",
                        {"user_email": user_email, "is_admin": is_admin, "token_length": len(self.admin_token)}
                    )
                    return True
                else:
                    self.log_test("POST /api/auth/login", False, f"Login response missing token or user data: {data}")
                    return False
            else:
                self.log_test("POST /api/auth/login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("POST /api/auth/login", False, f"Exception: {str(e)}")
            return False
    
    def test_auth_me_endpoint(self):
        """Test 2: GET /api/auth/me works with token"""
        if not self.admin_token:
            self.log_test("GET /api/auth/me", False, "No token available (login test failed)")
            return False
            
        try:
            response = self.session.get(
                f"{BASE_URL}/auth/me",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if "email" in data and "id" in data:
                    user_email = data.get("email")
                    user_id = data.get("id")
                    is_admin = data.get("is_admin", False)
                    
                    self.log_test(
                        "GET /api/auth/me", 
                        True, 
                        f"Auth verification successful. User: {user_email}, ID: {user_id}, Admin: {is_admin}",
                        {"user_email": user_email, "user_id": user_id, "is_admin": is_admin}
                    )
                    return True
                else:
                    self.log_test("GET /api/auth/me", False, f"Response missing user data: {data}")
                    return False
            else:
                self.log_test("GET /api/auth/me", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("GET /api/auth/me", False, f"Exception: {str(e)}")
            return False
    
    def test_auth_me_without_token(self):
        """Test 3: GET /api/auth/me fails without token (security check)"""
        try:
            response = requests.get(f"{BASE_URL}/auth/me")  # No auth header
            
            if response.status_code in [401, 403]:
                self.log_test(
                    "Auth Security Check", 
                    True, 
                    f"Properly rejected unauthenticated request with HTTP {response.status_code}",
                    {"status_code": response.status_code}
                )
                return True
            else:
                self.log_test("Auth Security Check", False, f"Should have returned 401/403 but got HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Auth Security Check", False, f"Exception: {str(e)}")
            return False
    
    def run_auth_verification(self):
        """Run focused auth verification tests"""
        print("🔐 Starting SWAVE Auth Verification Tests")
        print("=" * 50)
        
        # Test sequence
        tests = [
            self.test_login_endpoint,
            self.test_auth_me_endpoint,
            self.test_auth_me_without_token
        ]
        
        passed = 0
        total = len(tests)
        
        for test in tests:
            try:
                if test():
                    passed += 1
            except Exception as e:
                print(f"❌ CRITICAL ERROR in {test.__name__}: {str(e)}")
        
        print("\n" + "=" * 50)
        print(f"📊 Auth Test Results: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All auth tests passed! Backend auth is working correctly.")
            print("✅ CONCLUSION: Backend is NOT the source of the dashboard crash issue.")
        else:
            print(f"⚠️  {total - passed} auth test(s) failed. Backend may be contributing to the issue.")
        
        return passed, total, self.test_results

def main():
    """Main test execution"""
    tester = AuthVerificationTester()
    passed, total, results = tester.run_auth_verification()
    
    # Save results
    with open('/app/auth_verification_results.json', 'w') as f:
        json.dump({
            "summary": {
                "passed": passed,
                "total": total,
                "success_rate": f"{(passed/total)*100:.1f}%",
                "conclusion": "Backend auth working correctly" if passed == total else "Backend auth issues detected"
            },
            "test_results": results,
            "timestamp": datetime.now().isoformat()
        }, f, indent=2)
    
    print(f"\n📄 Results saved to: /app/auth_verification_results.json")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)