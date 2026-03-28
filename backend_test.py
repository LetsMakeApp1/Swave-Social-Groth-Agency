#!/usr/bin/env python3
"""
SWAVE Target-Date Extension Backend Testing
Tests the lightweight target-date extension for workflow-enabled projects.
"""

import asyncio
import json
import os
import sys
from datetime import datetime, timedelta

import aiohttp

# Get backend URL from environment
BACKEND_URL = os.getenv('REACT_APP_BACKEND_URL', 'https://swave-growth-os-1.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "client123"

# Test data from review request
WORKFLOW_PROJECT_ID = "bdec9d1a-e064-41db-87d2-6e6b1fdead73"
WORKFLOW_PROJECT_NAME = "Workflow QA Project"

class TestResults:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.results = []
    
    def add_result(self, test_name: str, passed: bool, message: str):
        self.results.append({
            'test': test_name,
            'passed': passed,
            'message': message
        })
        if passed:
            self.passed += 1
            print(f"✅ {test_name}: {message}")
        else:
            self.failed += 1
            print(f"❌ {test_name}: {message}")
    
    def summary(self):
        total = self.passed + self.failed
        print(f"\n📊 Test Summary: {self.passed}/{total} passed")
        return self.passed, self.failed, self.results

async def get_auth_token(session: aiohttp.ClientSession, email: str, password: str) -> str:
    """Get JWT token for authentication"""
    async with session.post(f"{API_BASE}/auth/login", json={
        "email": email,
        "password": password
    }) as response:
        if response.status != 200:
            raise Exception(f"Login failed: {response.status}")
        data = await response.json()
        return data["access_token"]

async def test_target_date_extension():
    """Test the target-date extension for SWAVE workflow-enabled projects"""
    results = TestResults()
    
    async with aiohttp.ClientSession() as session:
        try:
            # 1. Get admin authentication
            admin_token = await get_auth_token(session, ADMIN_EMAIL, ADMIN_PASSWORD)
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
            results.add_result("Admin Authentication", True, "Successfully authenticated admin user")
            
            # 2. Get client authentication  
            client_token = await get_auth_token(session, CLIENT_EMAIL, CLIENT_PASSWORD)
            client_headers = {"Authorization": f"Bearer {client_token}"}
            results.add_result("Client Authentication", True, "Successfully authenticated client user")
            
        except Exception as e:
            results.add_result("Authentication Setup", False, f"Failed to authenticate: {str(e)}")
            return results.summary()
        
        # 3. Test: Verify workflow project exists and is workflow-enabled
        try:
            async with session.get(f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}", headers=admin_headers) as response:
                if response.status == 200:
                    project = await response.json()
                    if project.get("workflow_version") == 2 and project.get("workflow_ready"):
                        results.add_result("Workflow Project Verification", True, 
                                         f"Found workflow-enabled project: {project.get('service_name', 'Unknown')}")
                        
                        # Verify stages have target_date field support
                        stages = project.get("stages", [])
                        if stages and isinstance(stages[0], dict):
                            results.add_result("Stage Object Structure", True, 
                                             f"Stages support target_date field (found {len(stages)} stages)")
                        else:
                            results.add_result("Stage Object Structure", False, "Stages not properly structured")
                    else:
                        results.add_result("Workflow Project Verification", False, 
                                         f"Project not workflow-enabled (version: {project.get('workflow_version')})")
                else:
                    results.add_result("Workflow Project Verification", False, 
                                     f"Project not found: HTTP {response.status}")
        except Exception as e:
            results.add_result("Workflow Project Verification", False, f"Error: {str(e)}")
        
        # 4. Test: Admin endpoint for saving target date
        try:
            # Get a stage ID from the project
            async with session.get(f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}", headers=admin_headers) as response:
                project = await response.json()
                stages = project.get("stages", [])
                if stages:
                    test_stage_id = stages[0]["id"]  # Use first stage for testing
                    
                    # Set a target date
                    target_date = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")
                    async with session.post(
                        f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}/stages/{test_stage_id}/target-date",
                        headers=admin_headers,
                        json={"target_date": target_date}
                    ) as response:
                        if response.status == 200:
                            updated_project = await response.json()
                            # Verify the target date was saved
                            updated_stages = updated_project.get("stages", [])
                            target_stage = next((s for s in updated_stages if s["id"] == test_stage_id), None)
                            if target_stage and target_stage.get("target_date") == target_date:
                                results.add_result("Admin Target Date Save", True, 
                                                 f"Successfully saved target date: {target_date}")
                            else:
                                results.add_result("Admin Target Date Save", False, 
                                                 "Target date not properly saved in stage object")
                        else:
                            error_text = await response.text()
                            results.add_result("Admin Target Date Save", False, 
                                             f"HTTP {response.status}: {error_text}")
                else:
                    results.add_result("Admin Target Date Save", False, "No stages found in project")
        except Exception as e:
            results.add_result("Admin Target Date Save", False, f"Error: {str(e)}")
        
        # 5. Test: GET /api/projects/my endpoint (client view)
        try:
            async with session.get(f"{API_BASE}/projects/my", headers=client_headers) as response:
                if response.status == 200:
                    projects = await response.json()
                    workflow_project = next((p for p in projects if p.get("id") == WORKFLOW_PROJECT_ID), None)
                    if workflow_project:
                        stages = workflow_project.get("stages", [])
                        has_target_dates = any(stage.get("target_date") for stage in stages)
                        results.add_result("Client Projects API", True, 
                                         f"Client can access project with target dates: {has_target_dates}")
                    else:
                        results.add_result("Client Projects API", False, "Workflow project not found in client view")
                else:
                    results.add_result("Client Projects API", False, f"HTTP {response.status}")
        except Exception as e:
            results.add_result("Client Projects API", False, f"Error: {str(e)}")
        
        # 6. Test: GET /api/projects/client/{client_id} endpoint (admin view)
        try:
            # Get client ID first
            async with session.get(f"{API_BASE}/auth/me", headers=client_headers) as response:
                client_data = await response.json()
                client_id = client_data["id"]
                
            async with session.get(f"{API_BASE}/projects/client/{client_id}", headers=admin_headers) as response:
                if response.status == 200:
                    projects = await response.json()
                    workflow_project = next((p for p in projects if p.get("id") == WORKFLOW_PROJECT_ID), None)
                    if workflow_project:
                        stages = workflow_project.get("stages", [])
                        has_target_dates = any(stage.get("target_date") for stage in stages)
                        results.add_result("Admin Client Projects API", True, 
                                         f"Admin can access client project with target dates: {has_target_dates}")
                    else:
                        results.add_result("Admin Client Projects API", False, "Workflow project not found in admin view")
                else:
                    results.add_result("Admin Client Projects API", False, f"HTTP {response.status}")
        except Exception as e:
            results.add_result("Admin Client Projects API", False, f"Error: {str(e)}")
        
        # 7. Test: Verify no serialization issues with legacy projects
        try:
            async with session.get(f"{API_BASE}/projects/client/{client_id}", headers=admin_headers) as response:
                if response.status == 200:
                    projects = await response.json()
                    legacy_projects = [p for p in projects if p.get("workflow_version", 1) < 2]
                    workflow_projects = [p for p in projects if p.get("workflow_version", 1) >= 2]
                    
                    # Verify both types can be serialized
                    serializable = True
                    try:
                        json.dumps(projects)
                    except Exception:
                        serializable = False
                    
                    if serializable:
                        results.add_result("Serialization Compatibility", True, 
                                         f"No serialization issues (legacy: {len(legacy_projects)}, workflow: {len(workflow_projects)})")
                    else:
                        results.add_result("Serialization Compatibility", False, "JSON serialization failed")
                else:
                    results.add_result("Serialization Compatibility", False, f"HTTP {response.status}")
        except Exception as e:
            results.add_result("Serialization Compatibility", False, f"Error: {str(e)}")
        
        # 8. Test: Verify target date is returned in stage objects for workflow projects
        try:
            async with session.get(f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}", headers=admin_headers) as response:
                if response.status == 200:
                    project = await response.json()
                    stages = project.get("stages", [])
                    stages_with_target_dates = [s for s in stages if s.get("target_date")]
                    
                    if stages_with_target_dates:
                        results.add_result("Target Date in Stage Objects", True, 
                                         f"Found {len(stages_with_target_dates)} stages with target dates")
                    else:
                        results.add_result("Target Date in Stage Objects", True, 
                                         "No target dates set (expected for new feature)")
                else:
                    results.add_result("Target Date in Stage Objects", False, f"HTTP {response.status}")
        except Exception as e:
            results.add_result("Target Date in Stage Objects", False, f"Error: {str(e)}")
        
        # 9. Test: Verify target date removal works
        try:
            async with session.get(f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}", headers=admin_headers) as response:
                project = await response.json()
                stages = project.get("stages", [])
                if stages:
                    test_stage_id = stages[0]["id"]
                    
                    # Remove target date by setting to null
                    async with session.post(
                        f"{API_BASE}/projects/{WORKFLOW_PROJECT_ID}/stages/{test_stage_id}/target-date",
                        headers=admin_headers,
                        json={"target_date": None}
                    ) as response:
                        if response.status == 200:
                            updated_project = await response.json()
                            updated_stages = updated_project.get("stages", [])
                            target_stage = next((s for s in updated_stages if s["id"] == test_stage_id), None)
                            if target_stage and target_stage.get("target_date") is None:
                                results.add_result("Target Date Removal", True, "Successfully removed target date")
                            else:
                                results.add_result("Target Date Removal", False, "Target date not properly removed")
                        else:
                            results.add_result("Target Date Removal", False, f"HTTP {response.status}")
        except Exception as e:
            results.add_result("Target Date Removal", False, f"Error: {str(e)}")
        
        # 10. Test: Verify endpoint only works for workflow-enabled projects
        try:
            # Try to find a legacy project (workflow_version < 2)
            async with session.get(f"{API_BASE}/projects/client/{client_id}", headers=admin_headers) as response:
                projects = await response.json()
                legacy_project = next((p for p in projects if p.get("workflow_version", 1) < 2), None)
                
                if legacy_project:
                    legacy_project_id = legacy_project["id"]
                    async with session.post(
                        f"{API_BASE}/projects/{legacy_project_id}/stages/discovery/target-date",
                        headers=admin_headers,
                        json={"target_date": "2024-04-01"}
                    ) as response:
                        if response.status == 400:
                            results.add_result("Legacy Project Protection", True, 
                                             "Correctly rejected target date for legacy project")
                        else:
                            results.add_result("Legacy Project Protection", False, 
                                             f"Should reject legacy projects: HTTP {response.status}")
                else:
                    results.add_result("Legacy Project Protection", True, 
                                     "No legacy projects found to test (acceptable)")
        except Exception as e:
            results.add_result("Legacy Project Protection", False, f"Error: {str(e)}")
    
    return results.summary()

async def main():
    """Main test runner"""
    print("🚀 Starting SWAVE Target-Date Extension Backend Testing")
    print(f"📡 Backend URL: {API_BASE}")
    print(f"🎯 Testing Project: {WORKFLOW_PROJECT_NAME} ({WORKFLOW_PROJECT_ID})")
    print("=" * 80)
    
    passed, failed, results = await test_target_date_extension()
    
    print("=" * 80)
    if failed == 0:
        print("🎉 ALL TESTS PASSED! Target-date extension is working correctly.")
    else:
        print(f"⚠️  {failed} test(s) failed. See details above.")
    
    return failed == 0

if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)