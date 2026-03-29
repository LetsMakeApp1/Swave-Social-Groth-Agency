#!/usr/bin/env python3
"""
Debug script to check SWAVE API response structure
"""

import requests
import json

# Configuration
BASE_URL = "https://growth-ops-suite-1.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
CLIENT_CREDENTIALS = {
    "email": "testclient@swave.com", 
    "password": "client123"
}

def debug_api():
    # Authenticate
    response = requests.post(f"{API_BASE}/auth/login", json=CLIENT_CREDENTIALS)
    if response.status_code != 200:
        print(f"Auth failed: {response.status_code}")
        return
    
    data = response.json()
    token = data.get("access_token")
    print(f"✅ Authentication successful")
    print(f"User data: {json.dumps(data.get('user', {}), indent=2)}")
    
    # Check projects API
    headers = {"Authorization": f"Bearer {token}"}
    response = requests.get(f"{API_BASE}/projects/my", headers=headers)
    
    print(f"\n📡 GET /api/projects/my")
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Response structure: {type(data)}")
        print(f"Response keys: {list(data.keys()) if isinstance(data, dict) else 'Not a dict'}")
        print(f"Full response: {json.dumps(data, indent=2)}")
    else:
        print(f"Error response: {response.text}")

if __name__ == "__main__":
    debug_api()