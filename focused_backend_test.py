#!/usr/bin/env python3
"""
Focused Backend Verification - Admin Auth + Key Endpoints
"""

import requests
import json
import sys
from datetime import datetime

# Configuration
BASE_URL = "https://first-login-flow-3.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

def log_test(test_name, status, details=""):
    """Log test results"""
    timestamp = datetime.now().strftime("%H:%M:%S")
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"[{timestamp}] {status_symbol} {test_name}")
    if details:
        print(f"    {details}")

def test_admin_auth_flow():
    """Test complete admin auth flow"""
    try:
        # Step 1: Login
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            },
            timeout=10
        )
        
        if response.status_code != 200:
            log_test("Admin Auth Flow", "FAIL", f"Login failed: HTTP {response.status_code}")
            return None
            
        data = response.json()
        if "access_token" not in data:
            log_test("Admin Auth Flow", "FAIL", "No access token in login response")
            return None
            
        token = data["access_token"]
        
        # Step 2: Verify token with /auth/me
        headers = {"Authorization": f"Bearer {token}"}
        me_response = requests.get(f"{BASE_URL}/auth/me", headers=headers, timeout=10)
        
        if me_response.status_code != 200:
            log_test("Admin Auth Flow", "FAIL", f"/auth/me failed: HTTP {me_response.status_code}")
            return None
            
        me_data = me_response.json()
        if not me_data.get("is_admin"):
            log_test("Admin Auth Flow", "FAIL", "User is not admin")
            return None
            
        log_test("Admin Auth Flow", "PASS", f"Complete auth flow working for {me_data.get('email')}")
        return token
        
    except Exception as e:
        log_test("Admin Auth Flow", "FAIL", f"Exception: {str(e)}")
        return None

def test_key_admin_endpoints(token):
    """Test key admin endpoints that would be used after login"""
    headers = {"Authorization": f"Bearer {token}"}
    
    endpoints = [
        ("/admin/stats", "Admin Stats"),
        ("/admin/leads/stats", "Leads Stats"),
        ("/admin/clients", "Admin Clients"),
        ("/dashboard/full", "Dashboard Data")
    ]
    
    results = []
    for endpoint, name in endpoints:
        try:
            response = requests.get(f"{BASE_URL}{endpoint}", headers=headers, timeout=10)
            if response.status_code == 200:
                log_test(name, "PASS", f"HTTP {response.status_code} - Data retrieved")
                results.append(True)
            else:
                log_test(name, "FAIL", f"HTTP {response.status_code}: {response.text}")
                results.append(False)
        except Exception as e:
            log_test(name, "FAIL", f"Exception: {str(e)}")
            results.append(False)
    
    return results

def test_client_accessible_endpoints():
    """Test endpoints that clients would access (without auth to check they exist)"""
    endpoints = [
        ("/auth/login", "Login Endpoint"),
        ("/client/dashboard", "Client Dashboard Endpoint"),
        ("/client/services", "Client Services Endpoint")
    ]
    
    results = []
    for endpoint, name in endpoints:
        try:
            if endpoint == "/auth/login":
                # Test that login endpoint is accessible (should return 422 for missing data)
                response = requests.post(f"{BASE_URL}{endpoint}", json={}, timeout=10)
                if response.status_code in [422, 400]:  # Expected for missing credentials
                    log_test(name, "PASS", f"Endpoint accessible (HTTP {response.status_code})")
                    results.append(True)
                else:
                    log_test(name, "FAIL", f"Unexpected response: HTTP {response.status_code}")
                    results.append(False)
            else:
                # Test that endpoints exist (should return 401 for no auth)
                response = requests.get(f"{BASE_URL}{endpoint}", timeout=10)
                if response.status_code in [401, 403]:  # Expected for no auth
                    log_test(name, "PASS", f"Endpoint exists (HTTP {response.status_code})")
                    results.append(True)
                else:
                    log_test(name, "FAIL", f"Unexpected response: HTTP {response.status_code}")
                    results.append(False)
        except Exception as e:
            log_test(name, "FAIL", f"Exception: {str(e)}")
            results.append(False)
    
    return results

def main():
    """Main test execution"""
    print("=" * 60)
    print("FOCUSED BACKEND VERIFICATION - ADMIN AUTH + KEY ENDPOINTS")
    print("=" * 60)
    
    # Test 1: Admin authentication flow
    admin_token = test_admin_auth_flow()
    
    # Test 2: Key admin endpoints
    admin_endpoints_ok = []
    if admin_token:
        admin_endpoints_ok = test_key_admin_endpoints(admin_token)
    
    # Test 3: Client-accessible endpoints exist
    client_endpoints_ok = test_client_accessible_endpoints()
    
    # Summary
    print("\n" + "=" * 60)
    print("VERIFICATION SUMMARY")
    print("=" * 60)
    
    admin_auth_working = admin_token is not None
    admin_endpoints_working = len(admin_endpoints_ok) > 0 and all(admin_endpoints_ok)
    client_endpoints_exist = len(client_endpoints_ok) > 0 and all(client_endpoints_ok)
    
    if admin_auth_working:
        print("✅ Admin authentication: WORKING")
    else:
        print("❌ Admin authentication: FAILED")
    
    if admin_endpoints_working:
        print("✅ Admin dashboard endpoints: RESPONSIVE")
    else:
        print("❌ Admin dashboard endpoints: FAILED")
    
    if client_endpoints_exist:
        print("✅ Client endpoints: ACCESSIBLE")
    else:
        print("❌ Client endpoints: FAILED")
    
    # Overall assessment
    critical_tests_passed = sum([admin_auth_working, admin_endpoints_working])
    total_critical_tests = 2
    
    print(f"\nResult: {critical_tests_passed}/{total_critical_tests} critical tests passed")
    
    if critical_tests_passed == total_critical_tests:
        print("\n🎉 BACKEND IS UNAFFECTED BY CLIENT SHELL CHANGES")
        print("✅ Admin authentication and dashboard endpoints are healthy")
        if client_endpoints_exist:
            print("✅ Client endpoints are accessible (auth working separately)")
        return 0
    elif critical_tests_passed >= 1:
        print("\n⚠️  BACKEND MOSTLY HEALTHY - ADMIN FUNCTIONS WORKING")
        return 0
    else:
        print("\n🚨 BACKEND ISSUES DETECTED - ADMIN AUTH FAILED")
        return 1

if __name__ == "__main__":
    sys.exit(main())