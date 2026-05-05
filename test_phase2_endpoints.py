#!/usr/bin/env python3

import concurrent.futures
import requests

# Test credentials from the requirements
TEST_EMAIL = "testclient@swave.com"
TEST_PASSWORD = "Test1234!"
BASE_URL = "https://funnel-check.preview.emergentagent.com/api"

def get_auth_token(session=None):
    """Get authentication token"""
    login_data = {
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    }
    
    req_session = session or requests

    try:
        response = req_session.post(f"{BASE_URL}/auth/login", json=login_data)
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
            response = req_session.post(f"{BASE_URL}/auth/register", json=register_data)
            if response.status_code == 200:
                return response.json().get('access_token')
    except Exception as e:
        print(f"Auth error: {e}")
    
    return None

def test_endpoint(endpoint_info, headers, session):
    """Worker function for concurrent endpoint testing"""
    name = endpoint_info[0]
    method = endpoint_info[1]
    endpoint = endpoint_info[2]
    payload = endpoint_info[3] if len(endpoint_info) > 3 else None
    
    url = f"{BASE_URL}{endpoint}"
    result = {"endpoint": name}
    output_lines = [f"\n🔍 Testing {name}..."]
    
    try:
        kwargs = {'headers': headers, 'timeout': 30}
        if payload:
            kwargs['json'] = payload
            
        if method == "GET":
            response = session.get(url, **kwargs)
        elif method == "POST":
            response = session.post(url, **kwargs)
            
        result["status"] = response.status_code
        
        if response.status_code == 200:
            output_lines.append(f"✅ {name} - PASSED (Status: {response.status_code})")
            try:
                data = response.json()
                keys = list(data.keys()) if isinstance(data, dict) else 'Non-dict response'
            except ValueError:
                data = None
                keys = 'Non-dict response'
            if method != "POST" or endpoint != "/support/message":
                output_lines.append(f"   Response keys: {keys}")
            result["success"] = True
        else:
            output_lines.append(f"❌ {name} - FAILED (Status: {response.status_code})")
            error_text = response.text[:200]
            output_lines.append(f"   Error: {error_text}")
            result["success"] = False
            result["error"] = error_text

    except Exception as e:
        output_lines.append(f"❌ {name} - ERROR: {str(e)}")
        result["success"] = False
        result["error"] = str(e)

    return result, output_lines

def test_phase2_endpoints():
    """Test Phase 2 specific endpoints"""
    print("🚀 Testing SWAVE Phase 2 Endpoints")
    print("="*50)
    
    with requests.Session() as session:
        # Get auth token
        token = get_auth_token(session)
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
            ("Support Messages", "GET", "/support/messages"),
            ("Send Support Message", "POST", "/support/message", {
                "subject": "Test Support Message",
                "message": "This is a test message from the API testing suite.",
                "category": "general"
            })
        ]

        results = []

        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(test_endpoint, ep, headers, session) for ep in endpoints]

            for future in futures:
                res, out = future.result()
                for line in out:
                    print(line)
                results.append(res)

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
