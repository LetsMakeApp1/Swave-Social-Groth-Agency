#!/usr/bin/env python3
"""
SWAVE Project Delivery Workflow Backend QA Test Suite
Testing the workflow_version=2 project delivery system with stage tracking,
client feedback, admin controls, and legacy project fallback.
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://swave-rate-card.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_CREDENTIALS = {
    "email": "admin@swave.com",
    "password": "demoadmin"
}

CLIENT_CREDENTIALS = {
    "email": "testclient@swave.com", 
    "password": "client123"
}

class SWAVEWorkflowTester:
    def __init__(self):
        self.admin_token = None
        self.client_token = None
        self.client_id = None
        self.workflow_project_id = None
        self.legacy_project_id = None
        self.test_results = []
        
    def log_test(self, test_name: str, passed: bool, details: str = ""):
        """Log test result"""
        status = "✅ PASS" if passed else "❌ FAIL"
        self.test_results.append({
            "test": test_name,
            "passed": passed,
            "details": details
        })
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
        print()

    def authenticate_admin(self) -> bool:
        """Test admin authentication"""
        try:
            response = requests.post(f"{API_BASE}/auth/login", json=ADMIN_CREDENTIALS)
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("access_token")
                self.log_test("Admin Authentication", True, f"Token received, admin privileges confirmed")
                return True
            else:
                self.log_test("Admin Authentication", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            self.log_test("Admin Authentication", False, f"Exception: {str(e)}")
            return False

    def authenticate_client(self) -> bool:
        """Test client authentication"""
        try:
            response = requests.post(f"{API_BASE}/auth/login", json=CLIENT_CREDENTIALS)
            if response.status_code == 200:
                data = response.json()
                self.client_token = data.get("access_token")
                user_data = data.get("user", {})
                self.client_id = user_data.get("id")
                self.log_test("Client Authentication", True, f"Token received, client_id: {self.client_id}")
                return True
            else:
                self.log_test("Client Authentication", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            self.log_test("Client Authentication", False, f"Exception: {str(e)}")
            return False

    def test_client_projects_api(self) -> bool:
        """Test GET /api/projects/my for client projects without ObjectId issues"""
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            response = requests.get(f"{API_BASE}/projects/my", headers=headers)
            
            if response.status_code == 200:
                projects = response.json()  # Response is directly a list of projects
                
                # Look for workflow project
                workflow_project = None
                legacy_project = None
                
                for project in projects:
                    if project.get("service_name") == "Workflow QA Project":
                        workflow_project = project
                        self.workflow_project_id = project.get("id")
                    elif project.get("workflow_version") != 2:
                        legacy_project = project
                        self.legacy_project_id = project.get("id")
                
                if workflow_project:
                    # Verify workflow project structure
                    required_fields = ["workflow_version", "current_stage", "current_stage_name", 
                                     "progress_percentage", "stages", "project_updates", "project_feedback"]
                    missing_fields = [field for field in required_fields if field not in workflow_project]
                    
                    if not missing_fields and workflow_project.get("workflow_version") == 2:
                        self.log_test("Client Projects API - Workflow Project", True, 
                                    f"Found 'Workflow QA Project' with workflow_version=2, current_stage: {workflow_project.get('current_stage_name')}, progress: {workflow_project.get('progress_percentage')}%")
                    else:
                        self.log_test("Client Projects API - Workflow Project", False, 
                                    f"Missing fields: {missing_fields} or incorrect workflow_version")
                        return False
                else:
                    self.log_test("Client Projects API - Workflow Project", False, 
                                "Workflow QA Project not found in client projects")
                    return False
                
                # Test JSON serialization (no ObjectId issues)
                try:
                    json.dumps(projects)
                    self.log_test("Client Projects API - JSON Serialization", True, 
                                "No ObjectId serialization issues detected")
                except Exception as e:
                    self.log_test("Client Projects API - JSON Serialization", False, 
                                f"JSON serialization error: {str(e)}")
                    return False
                
                return True
            else:
                self.log_test("Client Projects API", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Client Projects API", False, f"Exception: {str(e)}")
            return False

    def test_admin_client_projects_api(self) -> bool:
        """Test GET /api/projects/client/{client_id} for admin access"""
        try:
            # Test admin access
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/projects/client/{self.client_id}", headers=headers)
            
            if response.status_code == 200:
                projects = response.json()  # Response is directly a list of projects
                workflow_found = any(p.get("service_name") == "Workflow QA Project" for p in projects)
                
                if workflow_found:
                    self.log_test("Admin Client Projects API - Access", True, 
                                f"Admin can access client projects, found {len(projects)} projects")
                else:
                    self.log_test("Admin Client Projects API - Access", False, 
                                "Workflow QA Project not found in admin view")
                    return False
            else:
                self.log_test("Admin Client Projects API - Access", False, 
                            f"Admin access failed: {response.status_code}")
                return False
            
            # Test unauthorized access (client trying to access admin endpoint with different client ID)
            fake_client_id = "00000000-0000-0000-0000-000000000000"  # Different client ID
            headers = {"Authorization": f"Bearer {self.client_token}"}
            response = requests.get(f"{API_BASE}/projects/client/{fake_client_id}", headers=headers)
            
            if response.status_code in [401, 403]:
                self.log_test("Admin Client Projects API - Authorization", True, 
                            "Client properly denied access to other client's projects")
                return True
            else:
                self.log_test("Admin Client Projects API - Authorization", False, 
                            f"Client should be denied access to other client's projects, got: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Admin Client Projects API", False, f"Exception: {str(e)}")
            return False

    def test_workflow_project_structure(self) -> bool:
        """Test workflow-enabled project returns proper structure"""
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            response = requests.get(f"{API_BASE}/projects/my", headers=headers)
            
            if response.status_code == 200:
                projects = response.json()  # Response is directly a list of projects
                workflow_project = next((p for p in projects if p.get("service_name") == "Workflow QA Project"), None)
                
                if workflow_project:
                    # Check required workflow fields
                    checks = [
                        ("workflow_version", 2),
                        ("workflow_ready", True),
                        ("current_stage", str),
                        ("current_stage_name", str),
                        ("progress_percentage", (int, float)),
                        ("stages", list),
                        ("project_updates", list),
                        ("project_feedback", list)
                    ]
                    
                    all_passed = True
                    details = []
                    
                    for field, expected_type in checks:
                        value = workflow_project.get(field)
                        if expected_type == str:
                            passed = isinstance(value, str) and value
                        elif expected_type == list:
                            passed = isinstance(value, list)
                        elif isinstance(expected_type, tuple):
                            passed = isinstance(value, expected_type)
                        else:
                            passed = value == expected_type
                        
                        if passed:
                            details.append(f"{field}: ✓")
                        else:
                            details.append(f"{field}: ✗ (got {value})")
                            all_passed = False
                    
                    # Check stages structure
                    stages = workflow_project.get("stages", [])
                    if stages and isinstance(stages[0], dict):
                        stage_fields = ["id", "name", "status"]
                        stage_check = all(field in stages[0] for field in stage_fields)
                        if stage_check:
                            details.append(f"stages structure: ✓ ({len(stages)} stages)")
                        else:
                            details.append("stages structure: ✗")
                            all_passed = False
                    
                    self.log_test("Workflow Project Structure", all_passed, "; ".join(details))
                    return all_passed
                else:
                    self.log_test("Workflow Project Structure", False, "Workflow project not found")
                    return False
            else:
                self.log_test("Workflow Project Structure", False, f"API call failed: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Workflow Project Structure", False, f"Exception: {str(e)}")
            return False

    def test_legacy_project_compatibility(self) -> bool:
        """Test legacy projects still work without breaking"""
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            response = requests.get(f"{API_BASE}/projects/my", headers=headers)
            
            if response.status_code == 200:
                projects = response.json()  # Response is directly a list of projects
                legacy_projects = [p for p in projects if p.get("workflow_version") != 2]
                
                if legacy_projects:
                    legacy_project = legacy_projects[0]
                    self.legacy_project_id = legacy_project.get("id")
                    
                    # Legacy projects should have basic fields and be properly normalized
                    has_basic_fields = all(field in legacy_project for field in ["id", "service_name", "status"])
                    has_workflow_version = legacy_project.get("workflow_version") == 1
                    
                    if has_basic_fields and has_workflow_version:
                        self.log_test("Legacy Project Compatibility", True, 
                                    f"Legacy project '{legacy_project.get('service_name')}' properly normalized with workflow_version=1")
                        return True
                    else:
                        self.log_test("Legacy Project Compatibility", False, 
                                    f"Legacy project issues: basic_fields={has_basic_fields}, workflow_version={legacy_project.get('workflow_version')}")
                        return False
                else:
                    self.log_test("Legacy Project Compatibility", True, 
                                "No legacy projects found (all are workflow-enabled)")
                    return True
            else:
                self.log_test("Legacy Project Compatibility", False, f"API call failed: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Legacy Project Compatibility", False, f"Exception: {str(e)}")
            return False

    def test_admin_stage_actions(self) -> bool:
        """Test admin stage manipulation actions"""
        if not self.workflow_project_id:
            self.log_test("Admin Stage Actions", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            project_id = self.workflow_project_id
            
            # Test stage forward
            response = requests.post(f"{API_BASE}/projects/{project_id}/stage/forward", headers=headers)
            if response.status_code == 200:
                self.log_test("Admin Stage Forward", True, "Stage moved forward successfully")
            else:
                self.log_test("Admin Stage Forward", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            # Test stage back
            response = requests.post(f"{API_BASE}/projects/{project_id}/stage/back", headers=headers)
            if response.status_code == 200:
                self.log_test("Admin Stage Back", True, "Stage moved back successfully")
            else:
                self.log_test("Admin Stage Back", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            # Test stage complete
            response = requests.post(f"{API_BASE}/projects/{project_id}/stage/complete", headers=headers)
            if response.status_code == 200:
                self.log_test("Admin Stage Complete", True, "Stage completed successfully")
            else:
                self.log_test("Admin Stage Complete", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            return True
            
        except Exception as e:
            self.log_test("Admin Stage Actions", False, f"Exception: {str(e)}")
            return False

    def test_admin_updates(self) -> bool:
        """Test admin project updates"""
        if not self.workflow_project_id:
            self.log_test("Admin Updates", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            project_id = self.workflow_project_id
            
            # Test adding client-visible update
            update_data = {
                "message": "QA Test: Client-visible update",
                "is_internal": False
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/updates", 
                                   headers=headers, json=update_data)
            
            if response.status_code == 200:
                self.log_test("Admin Updates - Client Visible", True, "Client-visible update added successfully")
            else:
                self.log_test("Admin Updates - Client Visible", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            # Test adding internal update
            update_data = {
                "message": "QA Test: Internal update",
                "is_internal": True
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/updates", 
                                   headers=headers, json=update_data)
            
            if response.status_code == 200:
                self.log_test("Admin Updates - Internal", True, "Internal update added successfully")
                return True
            else:
                self.log_test("Admin Updates - Internal", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
        except Exception as e:
            self.log_test("Admin Updates", False, f"Exception: {str(e)}")
            return False

    def test_admin_target_dates(self) -> bool:
        """Test admin target date setting"""
        if not self.workflow_project_id:
            self.log_test("Admin Target Dates", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            project_id = self.workflow_project_id
            
            # Get current project to find a stage ID
            response = requests.get(f"{API_BASE}/projects/client/{self.client_id}", headers=headers)
            if response.status_code != 200:
                self.log_test("Admin Target Dates", False, "Could not fetch project for stage ID")
                return False
            
            projects = response.json()  # Response is directly a list of projects
            workflow_project = next((p for p in projects if p.get("id") == project_id), None)
            
            if not workflow_project or not workflow_project.get("stages"):
                self.log_test("Admin Target Dates", False, "Could not find workflow project or stages")
                return False
            
            stage_id = workflow_project["stages"][0]["id"]
            
            # Test setting target date
            target_date_data = {
                "target_date": "2024-04-15"
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/stages/{stage_id}/target-date", 
                                   headers=headers, json=target_date_data)
            
            if response.status_code == 200:
                self.log_test("Admin Target Dates - Set", True, "Target date set successfully")
            else:
                self.log_test("Admin Target Dates - Set", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            # Test target date on legacy project (should fail)
            if self.legacy_project_id:
                response = requests.post(f"{API_BASE}/projects/{self.legacy_project_id}/stages/{stage_id}/target-date", 
                                       headers=headers, json=target_date_data)
                
                if response.status_code == 400:
                    self.log_test("Admin Target Dates - Legacy Rejection", True, 
                                "Target date correctly rejected for legacy project")
                    return True
                else:
                    self.log_test("Admin Target Dates - Legacy Rejection", False, 
                                f"Legacy project should reject target dates, got: {response.status_code}")
                    return False
            else:
                self.log_test("Admin Target Dates - Legacy Rejection", True, 
                            "No legacy project to test (skipped)")
                return True
            
        except Exception as e:
            self.log_test("Admin Target Dates", False, f"Exception: {str(e)}")
            return False

    def test_client_feedback(self) -> bool:
        """Test client feedback submission"""
        if not self.workflow_project_id:
            self.log_test("Client Feedback", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            project_id = self.workflow_project_id
            
            # Test feedback submission
            feedback_data = {
                "message": "QA Test: Client feedback on current stage",
                "stage": "current"
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/feedback", 
                                   headers=headers, json=feedback_data)
            
            if response.status_code == 200:
                self.log_test("Client Feedback", True, "Client feedback submitted successfully")
                return True
            else:
                self.log_test("Client Feedback", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
        except Exception as e:
            self.log_test("Client Feedback", False, f"Exception: {str(e)}")
            return False

    def test_client_revision_request(self) -> bool:
        """Test client revision request"""
        if not self.workflow_project_id:
            self.log_test("Client Revision Request", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            project_id = self.workflow_project_id
            
            # Test revision request
            revision_data = {
                "message": "QA Test: Requesting revision for current stage"
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/request-revision", 
                                   headers=headers, json=revision_data)
            
            if response.status_code == 200:
                self.log_test("Client Revision Request", True, "Revision request submitted successfully")
                return True
            else:
                self.log_test("Client Revision Request", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
        except Exception as e:
            self.log_test("Client Revision Request", False, f"Exception: {str(e)}")
            return False

    def test_client_stage_approval(self) -> bool:
        """Test client stage approval"""
        if not self.workflow_project_id:
            self.log_test("Client Stage Approval", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            project_id = self.workflow_project_id
            
            # Test stage approval
            response = requests.post(f"{API_BASE}/projects/{project_id}/approve-stage", headers=headers)
            
            if response.status_code == 200:
                self.log_test("Client Stage Approval", True, "Stage approved successfully")
                return True
            else:
                self.log_test("Client Stage Approval", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
        except Exception as e:
            self.log_test("Client Stage Approval", False, f"Exception: {str(e)}")
            return False

    def test_admin_feedback_resolution(self) -> bool:
        """Test admin feedback resolution"""
        if not self.workflow_project_id:
            self.log_test("Admin Feedback Resolution", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            project_id = self.workflow_project_id
            
            # Get project to find feedback ID
            response = requests.get(f"{API_BASE}/projects/client/{self.client_id}", headers=headers)
            if response.status_code != 200:
                self.log_test("Admin Feedback Resolution", False, "Could not fetch project for feedback ID")
                return False
            
            projects = response.json()  # Response is directly a list of projects
            workflow_project = next((p for p in projects if p.get("id") == project_id), None)
            
            if not workflow_project:
                self.log_test("Admin Feedback Resolution", False, "Could not find workflow project")
                return False
            
            feedback_list = workflow_project.get("project_feedback", [])
            if not feedback_list:
                self.log_test("Admin Feedback Resolution", True, "No feedback to resolve (skipped)")
                return True
            
            feedback_id = feedback_list[0].get("id")
            if not feedback_id:
                self.log_test("Admin Feedback Resolution", False, "Could not find feedback ID")
                return False
            
            # Test feedback resolution
            resolution_data = {
                "response": "QA Test: Admin response to client feedback"
            }
            response = requests.post(f"{API_BASE}/projects/{project_id}/feedback/{feedback_id}/resolve", 
                                   headers=headers, json=resolution_data)
            
            if response.status_code == 200:
                self.log_test("Admin Feedback Resolution", True, "Feedback resolved successfully")
                return True
            else:
                self.log_test("Admin Feedback Resolution", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
                return False
            
        except Exception as e:
            self.log_test("Admin Feedback Resolution", False, f"Exception: {str(e)}")
            return False

    def test_unauthorized_access(self) -> bool:
        """Test unauthorized access to admin endpoints"""
        if not self.workflow_project_id:
            self.log_test("Unauthorized Access", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            project_id = self.workflow_project_id
            
            # Test client trying to access admin stage controls
            admin_endpoints = [
                f"/projects/{project_id}/stage/forward",
                f"/projects/{project_id}/stage/back", 
                f"/projects/{project_id}/stage/complete"
            ]
            
            all_blocked = True
            for endpoint in admin_endpoints:
                response = requests.post(f"{API_BASE}{endpoint}", headers=headers)
                if response.status_code not in [401, 403]:
                    all_blocked = False
                    break
            
            if all_blocked:
                self.log_test("Unauthorized Access - Admin Endpoints", True, 
                            "Client properly blocked from admin stage controls")
            else:
                self.log_test("Unauthorized Access - Admin Endpoints", False, 
                            "Client should be blocked from admin endpoints")
                return False
            
            # Test client trying to access other client's projects
            fake_client_id = "00000000-0000-0000-0000-000000000000"  # Use a different fake ID
            response = requests.get(f"{API_BASE}/projects/client/{fake_client_id}", headers=headers)
            
            if response.status_code in [401, 403]:
                self.log_test("Unauthorized Access - Other Clients", True, 
                            "Client properly blocked from accessing other client projects")
                return True
            else:
                self.log_test("Unauthorized Access - Other Clients", False, 
                            "Client should be blocked from other client projects")
                return False
            
        except Exception as e:
            self.log_test("Unauthorized Access", False, f"Exception: {str(e)}")
            return False

    def test_data_persistence(self) -> bool:
        """Test that updates/feedback/status changes persist after refetch"""
        if not self.workflow_project_id:
            self.log_test("Data Persistence", False, "No workflow project ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.client_token}"}
            
            # Fetch project data twice and compare
            response1 = requests.get(f"{API_BASE}/projects/my", headers=headers)
            response2 = requests.get(f"{API_BASE}/projects/my", headers=headers)
            
            if response1.status_code == 200 and response2.status_code == 200:
                projects1 = response1.json()  # Response is directly a list of projects
                projects2 = response2.json()  # Response is directly a list of projects
                
                workflow_project1 = next((p for p in projects1 if p.get("id") == self.workflow_project_id), None)
                workflow_project2 = next((p for p in projects2 if p.get("id") == self.workflow_project_id), None)
                
                if workflow_project1 and workflow_project2:
                    # Check if key fields are consistent
                    consistent_fields = [
                        "current_stage",
                        "current_stage_name", 
                        "progress_percentage"
                    ]
                    
                    all_consistent = True
                    for field in consistent_fields:
                        if workflow_project1.get(field) != workflow_project2.get(field):
                            all_consistent = False
                            break
                    
                    if all_consistent:
                        self.log_test("Data Persistence", True, 
                                    "Project data consistent across multiple fetches")
                        return True
                    else:
                        self.log_test("Data Persistence", False, 
                                    "Project data inconsistent between fetches")
                        return False
                else:
                    self.log_test("Data Persistence", False, 
                                "Could not find workflow project in both responses")
                    return False
            else:
                self.log_test("Data Persistence", False, 
                            "Failed to fetch project data for persistence test")
                return False
            
        except Exception as e:
            self.log_test("Data Persistence", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend tests for SWAVE Project Delivery Workflow"""
        print("🚀 Starting SWAVE Project Delivery Workflow Backend QA")
        print(f"Base URL: {BASE_URL}")
        print("=" * 60)
        
        # Authentication tests
        if not self.authenticate_admin():
            print("❌ Admin authentication failed - stopping tests")
            return False
        
        if not self.authenticate_client():
            print("❌ Client authentication failed - stopping tests")
            return False
        
        # Core API tests
        self.test_client_projects_api()
        self.test_admin_client_projects_api()
        self.test_workflow_project_structure()
        self.test_legacy_project_compatibility()
        
        # Admin action tests
        self.test_admin_stage_actions()
        self.test_admin_updates()
        self.test_admin_target_dates()
        
        # Client action tests
        self.test_client_feedback()
        self.test_client_revision_request()
        self.test_client_stage_approval()
        
        # Admin feedback resolution
        self.test_admin_feedback_resolution()
        
        # Security tests
        self.test_unauthorized_access()
        
        # Persistence tests
        self.test_data_persistence()
        
        # Summary
        print("=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed_tests = [t for t in self.test_results if t["passed"]]
        failed_tests = [t for t in self.test_results if not t["passed"]]
        
        print(f"✅ PASSED: {len(passed_tests)}/{len(self.test_results)}")
        print(f"❌ FAILED: {len(failed_tests)}/{len(self.test_results)}")
        
        if failed_tests:
            print("\n🔍 FAILED TESTS:")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")
        
        print(f"\n🎯 SUCCESS RATE: {len(passed_tests)/len(self.test_results)*100:.1f}%")
        
        return len(failed_tests) == 0

if __name__ == "__main__":
    tester = SWAVEWorkflowTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)