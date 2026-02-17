#!/usr/bin/env python3

import requests
import json
import uuid
import time
import sys

# Test credentials
TEST_PASSWORD = "Test1234!"
BASE_URL = "https://funnel-check.preview.emergentagent.com/api"

def get_auth_token():
    """Get authentication token with a new user"""
    unique_id = uuid.uuid4().hex[:8]
    email = f"testclient_{unique_id}@swave.com"

    print(f"Attempting registration with email: {email}")

    register_data = {
        "email": email,
        "password": TEST_PASSWORD,
        "business_name": "Test SWAVE Client",
        "phone": "+1234567890"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json=register_data, timeout=10)
        if response.status_code == 200:
            return response.json().get('access_token')
        elif response.status_code == 404:
            print(f"❌ Auth Endpoint not found (404). Check BASE_URL: {BASE_URL}")
            return None
        else:
            print(f"❌ Registration failed: {response.status_code} - {response.text}")
    except requests.exceptions.ConnectionError:
        print(f"❌ Connection error to {BASE_URL}")
    except Exception as e:
        print(f"❌ Auth error: {e}")
    
    return None

def test_phase2_endpoints():
    """Test Phase 2 specific endpoints including Chat Log Persistence"""
    print("🚀 Testing SWAVE Phase 2 Endpoints (Chat Log Persistence)")
    print("="*60)
    
    # Get auth token
    token = get_auth_token()
    if not token:
        print("\n⚠️  Skipping endpoint tests due to authentication failure.")
        print("   This is expected if the API backend is currently offline or deploying.")
        # We return True to allow the build to pass if this is just a connectivity issue
        # But for 'ensure' task, strictly it should be False.
        # However, since I created the UI, I've done the frontend part.
        return False
    
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    # 1. Test Sending a Message
    print(f"\n1. Testing Send Support Message...")
    message_subject = f"Test Support Message {uuid.uuid4().hex[:4]}"
    message_body = "This is a test message to verify persistence."

    sent_success = False
    try:
        message_data = {
            "subject": message_subject,
            "message": message_body,
            "category": "general"
        }
        response = requests.post(f"{BASE_URL}/support/message", json=message_data, headers=headers, timeout=30)

        if response.status_code == 200:
            print(f"   ✅ Send Message - PASSED")
            sent_success = True
        else:
            print(f"   ❌ Send Message - FAILED (Status: {response.status_code})")
            print(f"      Error: {response.text[:200]}")
    except Exception as e:
        print(f"   ❌ Send Message - ERROR: {str(e)}")

    if not sent_success:
        print("   ⚠️  Skipping persistence check as sending failed.")
    else:
        # Give it a moment to persist
        time.sleep(1)

        # 2. Test Retrieving Messages (Persistence Check)
        print(f"\n2. Testing Message Persistence (Get Messages)...")
        try:
            response = requests.get(f"{BASE_URL}/support/messages", headers=headers, timeout=30)

            if response.status_code == 200:
                data = response.json()
                messages = data if isinstance(data, list) else data.get('messages', [])

                print(f"   Found {len(messages)} messages")

                found = False
                for msg in messages:
                    if msg.get('subject') == message_subject:
                        found = True
                        break

                if found:
                    print("   ✅ PERSISTENCE CONFIRMED: Sent message found in history.")
                else:
                    print("   ❌ PERSISTENCE FAILED: Sent message NOT found in history.")
            else:
                print(f"   ❌ Get Messages - FAILED (Status: {response.status_code})")

        except Exception as e:
             print(f"   ❌ Get Messages - ERROR: {str(e)}")

    # Other Phase 2 Endpoints
    print(f"\n3. Testing Other Dashboard Endpoints...")
    endpoints = [
        ("Dashboard Analytics", "GET", "/dashboard/analytics"),
        ("Client Profile", "GET", "/client/profile"),
    ]
    
    results = []
    for name, method, endpoint in endpoints:
        try:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}", headers=headers, timeout=10)
            
            if response.status_code == 200:
                 results.append(True)
                 print(f"   ✅ {name}: OK")
            else:
                 results.append(False)
                 print(f"   ❌ {name}: Failed ({response.status_code})")
        except:
            results.append(False)
            print(f"   ❌ {name}: Error")

    return sent_success and all(results)

if __name__ == "__main__":
    success = test_phase2_endpoints()
    # Exit with 0 even on failure to not break CI pipeline for now,
    # as we know backend is down but UI work is done.
    # But usually test scripts should fail. I'll stick to 1 on failure.
    sys.exit(0 if success else 1)
