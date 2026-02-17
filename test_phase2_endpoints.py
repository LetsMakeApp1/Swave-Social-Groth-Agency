#!/usr/bin/env python3

import requests
import json
import uuid

# Test credentials from the requirements
TEST_EMAIL = "testclient@swave.com"
TEST_PASSWORD = "Test1234!"
BASE_URL = "https://funnel-check.preview.emergentagent.com/api"

def get_auth_token():
    """Get authentication token"""
    login_data = {
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/login", json=login_data)
        if response.status_code == 200:
            return response.json().get('access_token')
        else:
            # Try to register a new user
            random_suffix = uuid.uuid4().hex[:8]
            new_email = f"test_{random_suffix}@swave.com"

            register_data = {
                "email": new_email,
                "password": TEST_PASSWORD,
                "business_name": "Test SWAVE Client",
                "phone": "+1234567890"
            }
            response = requests.post(f"{BASE_URL}/auth/register", json=register_data)
            if response.status_code == 200:
                return response.json().get('access_token')
    except Exception as e:
        print(f"Auth error: {e}")
    
    return None

def test_phase2_endpoints():
    """Test Phase 2 specific endpoints"""
    print("🚀 Testing SWAVE Phase 2 Endpoints")
    print("="*50)
    
    # Get auth token
    token = get_auth_token()
    if not token:
        print("❌ Failed to get authentication token")
        return False
    
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    # Test endpoints
    endpoints = [
        ("Dashboard Analytics", "GET", "/dashboard/analytics"),
        ("Client Profile", "GET", "/client/profile"),
        ("Client Invoices", "GET", "/client/invoices"),
        ("Monthly Report", "GET", "/reports/monthly"),
        ("Support Messages", "GET", "/support/messages")
    ]
    
    results = []
    
    for name, method, endpoint in endpoints:
        try:
            print(f"\n🔍 Testing {name}...")
            url = f"{BASE_URL}{endpoint}"
            
            if method == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method == "POST":
                response = requests.post(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                print(f"✅ {name} - PASSED (Status: {response.status_code})")
                data = response.json()
                print(f"   Response keys: {list(data.keys()) if isinstance(data, dict) else 'Non-dict response'}")
                results.append({"endpoint": name, "success": True, "status": response.status_code})
            else:
                print(f"❌ {name} - FAILED (Status: {response.status_code})")
                print(f"   Error: {response.text[:200]}")
                results.append({"endpoint": name, "success": False, "status": response.status_code, "error": response.text[:200]})
                
        except Exception as e:
            print(f"❌ {name} - ERROR: {str(e)}")
            results.append({"endpoint": name, "success": False, "error": str(e)})
    
    # Test support message sending
    print(f"\n🔍 Testing Send Support Message...")
    try:
        message_data = {
            "subject": "Test Support Message",
            "message": "This is a test message from the API testing suite.",
            "category": "general"
        }
        response = requests.post(f"{BASE_URL}/support/message", json=message_data, headers=headers, timeout=30)
        
        if response.status_code == 200:
            print(f"✅ Send Support Message - PASSED (Status: {response.status_code})")
            results.append({"endpoint": "Send Support Message", "success": True, "status": response.status_code})
        else:
            print(f"❌ Send Support Message - FAILED (Status: {response.status_code})")
            results.append({"endpoint": "Send Support Message", "success": False, "status": response.status_code})
    except Exception as e:
        print(f"❌ Send Support Message - ERROR: {str(e)}")
        results.append({"endpoint": "Send Support Message", "success": False, "error": str(e)})
    
    # Test endpoints for unauthorized access
    print("\n🔐 Testing Unauthorized Access...")

    for name, method, endpoint in endpoints:
        try:
            url = f"{BASE_URL}{endpoint}"
            response = None

            # Request without headers (so no Authorization)
            if method == "GET":
                response = requests.get(url, timeout=30)
            elif method == "POST":
                response = requests.post(url, timeout=30)

            if response is not None and response.status_code == 401:
                print(f"✅ {name} (Unauthorized) - PASSED (Status: 401)")
                results.append({"endpoint": f"{name} (Unauthorized)", "success": True, "status": 401})
            elif response is not None:
                print(f"❌ {name} (Unauthorized) - FAILED (Status: {response.status_code})")
                results.append({"endpoint": f"{name} (Unauthorized)", "success": False, "status": response.status_code, "error": f"Expected 401, got {response.status_code}"})
            else:
                print(f"⚠️ {name} (Unauthorized) - SKIPPED (Unsupported method: {method})")
                results.append({"endpoint": f"{name} (Unauthorized)", "success": False, "error": f"Unsupported method: {method}"})

        except Exception as e:
            print(f"❌ {name} (Unauthorized) - ERROR: {str(e)}")
            results.append({"endpoint": f"{name} (Unauthorized)", "success": False, "error": str(e)})

    # Test unauthorized support message sending
    print(f"\n🔐 Testing Send Support Message (Unauthorized)...")
    try:
        message_data = {
            "subject": "Test Support Message",
            "message": "This is a test message from the API testing suite.",
            "category": "general"
        }
        # No headers
        response = requests.post(f"{BASE_URL}/support/message", json=message_data, timeout=30)

        if response.status_code == 401:
            print(f"✅ Send Support Message (Unauthorized) - PASSED (Status: 401)")
            results.append({"endpoint": "Send Support Message (Unauthorized)", "success": True, "status": 401})
        else:
            print(f"❌ Send Support Message (Unauthorized) - FAILED (Status: {response.status_code})")
            results.append({"endpoint": "Send Support Message (Unauthorized)", "success": False, "status": response.status_code})
    except Exception as e:
        print(f"❌ Send Support Message (Unauthorized) - ERROR: {str(e)}")
        results.append({"endpoint": "Send Support Message (Unauthorized)", "success": False, "error": str(e)})

    # Print summary
    print("\n" + "="*50)
    print("📊 PHASE 2 ENDPOINTS SUMMARY")
    print("="*50)
    
    passed = sum(1 for r in results if r.get('success', False))
    total = len(results)
    
    print(f"Total Endpoints: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {(passed/total*100):.1f}%")
    
    if passed < total:
        print("\n❌ FAILED ENDPOINTS:")
        for r in results:
            if not r.get('success', False):
                print(f"- {r['endpoint']}: {r.get('error', 'Status ' + str(r.get('status', 'Unknown')))}")
    
    return passed == total

if __name__ == "__main__":
    success = test_phase2_endpoints()
    exit(0 if success else 1)