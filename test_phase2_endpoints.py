#!/usr/bin/env python3

import requests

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
            # Try to register first
            register_data = {
                "email": TEST_EMAIL,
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

def test_endpoint(name, method, url, headers, json_payload=None):
    """Helper function to test an endpoint and handle logging/errors"""
    try:
        print(f"\n🔍 Testing {name}...")
        response = requests.request(method, url, headers=headers, json=json_payload, timeout=30)

        if response.status_code == 200:
            print(f"✅ {name} - PASSED (Status: {response.status_code})")
            try:
                data = response.json()
                print(f"   Response keys: {list(data.keys()) if isinstance(data, dict) else 'Non-dict response'}")
            except ValueError:
                pass
            return {"endpoint": name, "success": True, "status": response.status_code}
        else:
            print(f"❌ {name} - FAILED (Status: {response.status_code})")
            print(f"   Error: {response.text[:200]}")
            return {"endpoint": name, "success": False, "status": response.status_code, "error": response.text[:200]}

    except requests.exceptions.RequestException as e:
        print(f"❌ {name} - ERROR: {str(e)}")
        return {"endpoint": name, "success": False, "error": str(e)}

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
        url = f"{BASE_URL}{endpoint}"
        result = test_endpoint(name, method, url, headers)
        results.append(result)
    
    # Test support message sending
    message_data = {
        "subject": "Test Support Message",
        "message": "This is a test message from the API testing suite.",
        "category": "general"
    }
    result = test_endpoint("Send Support Message", "POST", f"{BASE_URL}/support/message", headers, json_payload=message_data)
    results.append(result)
    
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