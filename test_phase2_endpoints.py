#!/usr/bin/env python3

import requests
import concurrent.futures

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

def test_single_endpoint(endpoint_tuple, headers, timeout=30):
    name, method, endpoint, payload = endpoint_tuple
    url = f"{BASE_URL}{endpoint}"
    buffer = f"\n🔍 Testing {name}...\n"
    result = {"endpoint": name, "success": False}

    try:
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=timeout)
        elif method == "POST":
            response = requests.post(url, headers=headers, json=payload, timeout=timeout)

        result["status"] = response.status_code
        if response.status_code == 200:
            buffer += f"✅ {name} - PASSED (Status: {response.status_code})\n"
            try:
                data = response.json()
                keys = list(data.keys()) if isinstance(data, dict) else 'Non-dict response'
                buffer += f"   Response keys: {keys}\n"
            except ValueError:
                buffer += "   Non-JSON response\n"
            result["success"] = True
        else:
            buffer += f"❌ {name} - FAILED (Status: {response.status_code})\n"
            buffer += f"   Error: {response.text[:200]}\n"
            result["error"] = response.text[:200]

    except Exception as e:
        buffer += f"❌ {name} - ERROR: {str(e)}\n"
        result["error"] = str(e)

    return result, buffer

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
        ("Dashboard Analytics", "GET", "/dashboard/analytics", None),
        ("Client Profile", "GET", "/client/profile", None),
        ("Client Invoices", "GET", "/client/invoices", None),
        ("Monthly Report", "GET", "/reports/monthly", None),
        ("Support Messages", "GET", "/support/messages", None),
        ("Send Support Message", "POST", "/support/message", {
            "subject": "Test Support Message",
            "message": "This is a test message from the API testing suite.",
            "category": "general"
        })
    ]
    
    results = []
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(10, len(endpoints))) as executor:
        futures = [executor.submit(test_single_endpoint, ep, headers) for ep in endpoints]
        for future in concurrent.futures.as_completed(futures):
            result, buffer = future.result()
            print(buffer, end='')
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