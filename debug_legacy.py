#!/usr/bin/env python3
"""
Debug legacy project structure
"""

import requests
import json

# Configuration
BASE_URL = "https://first-login-flow-3.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
CLIENT_CREDENTIALS = {
    "email": "testclient@swave.com", 
    "password": "client123"
}

def debug_legacy():
    # Authenticate
    response = requests.post(f"{API_BASE}/auth/login", json=CLIENT_CREDENTIALS)
    if response.status_code != 200:
        print(f"Auth failed: {response.status_code}")
        return
    
    data = response.json()
    token = data.get("access_token")
    
    # Check projects API
    headers = {"Authorization": f"Bearer {token}"}
    response = requests.get(f"{API_BASE}/projects/my", headers=headers)
    
    if response.status_code == 200:
        projects = response.json()
        
        print("All projects:")
        for i, project in enumerate(projects):
            print(f"\nProject {i+1}:")
            print(f"  Name: {project.get('service_name')}")
            print(f"  Workflow Version: {project.get('workflow_version')}")
            print(f"  Has ID: {'id' in project}")
            print(f"  Has Name: {'service_name' in project}")
            print(f"  Has Status: {'status' in project}")
            
            if project.get("workflow_version") != 2:
                print(f"  >>> LEGACY PROJECT FOUND <<<")
                print(f"  All fields: {list(project.keys())}")

if __name__ == "__main__":
    debug_legacy()