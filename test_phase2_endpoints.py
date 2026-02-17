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

    def check_endpoint(endpoint_data):
        name, method, endpoint = endpoint_data
        result_info = {"endpoint": name, "success": False}
        output = []

        output.append(f"\n🔍 Testing {name}...")
        url = f"{BASE_URL}{endpoint}"

        response = None
        try:
            if method == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method == "POST":
                response = requests.post(url, headers=headers, timeout=30)
            
            if response is not None:
                if response.status_code == 200:
                    output.append(f"✅ {name} - PASSED (Status: {response.status_code})")
                    data = response.json()
                    keys_str = list(data.keys()) if isinstance(data, dict) else 'Non-dict response'
                    output.append(f"   Response keys: {keys_str}")
                    result_info.update({"success": True, "status": response.status_code})
                else:
                    output.append(f"❌ {name} - FAILED (Status: {response.status_code})")
                    output.append(f"   Error: {response.text[:200]}")
                    result_info.update({"status": response.status_code, "error": response.text[:200]})
            else:
                 output.append(f"❌ {name} - FAILED (No Response)")
                 result_info.update({"error": "No response returned"})

        except Exception as e:
            output.append(f"❌ {name} - ERROR: {str(e)}")
            result_info["error"] = str(e)

        return result_info, "\n".join(output)

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        future_to_endpoint = {executor.submit(check_endpoint, ep): ep for ep in endpoints}
        for future in concurrent.futures.as_completed(future_to_endpoint):
            res_info, output_text = future.result()
            print(output_text)
            results.append(res_info)
    
    # Test support message sending
    print("\n🔍 Testing Send Support Message...")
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
