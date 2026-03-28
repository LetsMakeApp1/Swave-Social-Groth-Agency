#!/usr/bin/env python3
"""
SWAVE Project Delivery Workflow System - Backend API Testing
Tests all workflow-related endpoints and functionality.
"""

import asyncio
import json
import os
import sys
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import aiohttp

# Configuration
BACKEND_URL = "https://swave-growth-os-1.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "client123"

class WorkflowTester:
    def __init__(self):
        self.session: Optional[aiohttp.ClientSession] = None
        self.admin_token: Optional[str] = None
        self.client_token: Optional[str] = None
        self.test_results: List[Dict[str, Any]] = []
        self.workflow_project_id: Optional[str] = None

    async def setup(self):
        """Initialize HTTP session and authenticate"""
        self.session = aiohttp.ClientSession()
        
        # Authenticate admin
        admin_auth = await self._authenticate(ADMIN_EMAIL, ADMIN_PASSWORD)
        if admin_auth:
            self.admin_token = admin_auth["access_token"]
            print("✓ Admin authentication successful")
        else:
            raise Exception("❌ Admin authentication failed")
        
        # Authenticate client
        client_auth = await self._authenticate(CLIENT_EMAIL, CLIENT_PASSWORD)
        if client_auth:
            self.client_token = client_auth["access_token"]
            print("✓ Client authentication successful")
        else:
            raise Exception("❌ Client authentication failed")

    async def cleanup(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()

    async def _authenticate(self, email: str, password: str) -> Optional[Dict[str, Any]]:
        """Authenticate and return token data"""
        try:
            async with self.session.post(
                f"{BACKEND_URL}/auth/login",
                json={"email": email, "password": password}
            ) as response:
                if response.status == 200:
                    return await response.json()
                else:
                    print(f"❌ Auth failed for {email}: {response.status}")
                    return None
        except Exception as e:
            print(f"❌ Auth error for {email}: {e}")
            return None

    def _admin_headers(self) -> Dict[str, str]:
        """Get headers with admin authorization"""
        return {"Authorization": f"Bearer {self.admin_token}"}

    def _client_headers(self) -> Dict[str, str]:
        """Get headers with client authorization"""
        return {"Authorization": f"Bearer {self.client_token}"}

    async def _api_call(self, method: str, endpoint: str, headers: Optional[Dict[str, str]] = None, 
                       json_data: Optional[Dict[str, Any]] = None) -> tuple[int, Optional[Dict[str, Any]]]:
        """Make API call and return status code and response data"""
        try:
            url = f"{BACKEND_URL}{endpoint}"
            async with self.session.request(method, url, headers=headers, json=json_data) as response:
                try:
                    data = await response.json()
                except:
                    data = None
                return response.status, data
        except Exception as e:
            print(f"❌ API call error: {e}")
            return 500, None

    def _record_test(self, test_name: str, passed: bool, details: str = "", data: Optional[Dict[str, Any]] = None):
        """Record test result"""
        result = {
            "test": test_name,
            "passed": passed,
            "details": details,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        self.test_results.append(result)
        status = "✓" if passed else "❌"
        print(f"{status} {test_name}: {details}")

    async def test_stage_presets(self):
        """Test 1: Stage presets endpoint"""
        print("\n=== Testing Stage Presets ===")
        
        status, data = await self._api_call("GET", "/projects/stage-presets")
        
        if status == 200 and data:
            presets = data.get("presets", {})
            definitions = data.get("definitions", {})
            labels = data.get("labels", {})
            
            # Check for required project types
            required_types = ["website", "app", "branding", "automation"]
            found_types = []
            
            for project_type in required_types:
                if project_type in presets and project_type in definitions:
                    found_types.append(project_type)
                    stages = definitions[project_type]
                    if stages and len(stages) > 0:
                        self._record_test(
                            f"Stage preset - {project_type}",
                            True,
                            f"Found {len(stages)} stages: {[s['name'] for s in stages[:3]]}..."
                        )
                    else:
                        self._record_test(
                            f"Stage preset - {project_type}",
                            False,
                            "No stages found in preset"
                        )
                else:
                    self._record_test(
                        f"Stage preset - {project_type}",
                        False,
                        "Project type not found in presets"
                    )
            
            self._record_test(
                "Stage presets API",
                len(found_types) >= 4,
                f"Found {len(found_types)}/4 required presets: {found_types}",
                {"presets_count": len(presets), "labels_count": len(labels)}
            )
        else:
            self._record_test(
                "Stage presets API",
                False,
                f"API call failed: {status}",
                data
            )

    async def test_workflow_project_creation(self):
        """Test 2: Find and verify workflow-enabled project"""
        print("\n=== Testing Workflow Project ===")
        
        # Get client projects to find the workflow QA project
        status, data = await self._api_call("GET", "/projects/my", headers=self._client_headers())
        
        if status == 200 and data:
            workflow_project = None
            for project in data:
                if project.get("service_name") == "Workflow QA Project":
                    workflow_project = project
                    self.workflow_project_id = project["id"]
                    break
            
            if workflow_project:
                # Verify workflow fields
                required_fields = [
                    "project_type", "current_stage", "stages", "progress_percentage",
                    "last_update", "project_updates", "project_feedback"
                ]
                
                missing_fields = []
                present_fields = []
                
                for field in required_fields:
                    if field in workflow_project and workflow_project[field] is not None:
                        present_fields.append(field)
                    else:
                        missing_fields.append(field)
                
                # Check workflow_version and compatibility
                workflow_version = workflow_project.get("workflow_version")
                workflow_ready = workflow_project.get("workflow_ready")
                
                self._record_test(
                    "Workflow project found",
                    True,
                    f"Project ID: {workflow_project['id']}, Type: {workflow_project.get('project_type')}",
                    {
                        "project_id": workflow_project["id"],
                        "project_type": workflow_project.get("project_type"),
                        "current_stage": workflow_project.get("current_stage"),
                        "progress": workflow_project.get("progress_percentage")
                    }
                )
                
                self._record_test(
                    "Workflow project fields",
                    len(missing_fields) == 0,
                    f"Present: {present_fields}, Missing: {missing_fields}",
                    {"present_fields": present_fields, "missing_fields": missing_fields}
                )
                
                self._record_test(
                    "Workflow compatibility",
                    workflow_version >= 2 and workflow_ready,
                    f"Version: {workflow_version}, Ready: {workflow_ready}",
                    {"workflow_version": workflow_version, "workflow_ready": workflow_ready}
                )
                
                # Verify stages structure
                stages = workflow_project.get("stages", [])
                if stages:
                    stage_statuses = [s.get("status") for s in stages]
                    active_stages = [s for s in stages if s.get("status") == "active"]
                    completed_stages = [s for s in stages if s.get("status") == "completed"]
                    
                    self._record_test(
                        "Workflow stages structure",
                        len(stages) > 0 and len(active_stages) <= 1,
                        f"Total: {len(stages)}, Active: {len(active_stages)}, Completed: {len(completed_stages)}",
                        {"total_stages": len(stages), "stage_statuses": stage_statuses}
                    )
                else:
                    self._record_test(
                        "Workflow stages structure",
                        False,
                        "No stages found in project"
                    )
            else:
                self._record_test(
                    "Workflow project found",
                    False,
                    "Workflow QA Project not found in client projects"
                )
        else:
            self._record_test(
                "Get client projects",
                False,
                f"API call failed: {status}",
                data
            )

    async def test_stage_transitions(self):
        """Test 3: Stage transition endpoints"""
        print("\n=== Testing Stage Transitions ===")
        
        if not self.workflow_project_id:
            self._record_test(
                "Stage transitions",
                False,
                "No workflow project ID available for testing"
            )
            return
        
        # Get current project state
        status, project_data = await self._api_call(
            "GET", 
            f"/projects/{self.workflow_project_id}",
            headers=self._client_headers()
        )
        
        if status != 200:
            self._record_test(
                "Get project for transitions",
                False,
                f"Failed to get project: {status}"
            )
            return
        
        original_stage = project_data.get("current_stage")
        original_progress = project_data.get("progress_percentage")
        
        # Test move forward
        status, forward_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/stage/forward",
            headers=self._admin_headers()
        )
        
        if status == 200 and forward_data:
            new_stage = forward_data.get("current_stage")
            new_progress = forward_data.get("progress_percentage")
            
            self._record_test(
                "Move stage forward",
                new_stage != original_stage or new_progress != original_progress,
                f"Stage: {original_stage} → {new_stage}, Progress: {original_progress}% → {new_progress}%",
                {"original_stage": original_stage, "new_stage": new_stage}
            )
        else:
            self._record_test(
                "Move stage forward",
                False,
                f"API call failed: {status}",
                forward_data
            )
        
        # Test move back
        status, back_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/stage/back",
            headers=self._admin_headers()
        )
        
        if status == 200 and back_data:
            back_stage = back_data.get("current_stage")
            self._record_test(
                "Move stage back",
                True,
                f"Moved back to stage: {back_stage}",
                {"back_stage": back_stage}
            )
        else:
            self._record_test(
                "Move stage back",
                False,
                f"API call failed: {status}",
                back_data
            )
        
        # Test complete stage
        status, complete_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/stage/complete",
            headers=self._admin_headers()
        )
        
        if status == 200 and complete_data:
            completed_stage = complete_data.get("current_stage")
            completed_progress = complete_data.get("progress_percentage")
            
            self._record_test(
                "Complete stage",
                True,
                f"Stage completed, now at: {completed_stage} ({completed_progress}%)",
                {"completed_stage": completed_stage, "progress": completed_progress}
            )
        else:
            self._record_test(
                "Complete stage",
                False,
                f"API call failed: {status}",
                complete_data
            )

    async def test_feedback_and_approvals(self):
        """Test 4: Feedback and approval endpoints"""
        print("\n=== Testing Feedback & Approvals ===")
        
        if not self.workflow_project_id:
            self._record_test(
                "Feedback and approvals",
                False,
                "No workflow project ID available for testing"
            )
            return
        
        # Test client feedback submission
        feedback_message = f"Test feedback submitted at {datetime.now().strftime('%H:%M:%S')}"
        status, feedback_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/feedback",
            headers=self._client_headers(),
            json_data={
                "message": feedback_message,
                "attachments": []
            }
        )
        
        if status == 200 and feedback_data:
            feedback_items = feedback_data.get("project_feedback", [])
            latest_feedback = feedback_items[0] if feedback_items else None
            
            if latest_feedback and latest_feedback.get("message") == feedback_message:
                feedback_id = latest_feedback.get("id")
                self._record_test(
                    "Client feedback submission",
                    True,
                    f"Feedback submitted: {feedback_message[:50]}...",
                    {"feedback_id": feedback_id, "status": latest_feedback.get("status")}
                )
                
                # Test admin feedback resolve
                resolve_message = f"Feedback resolved at {datetime.now().strftime('%H:%M:%S')}"
                status, resolve_data = await self._api_call(
                    "POST",
                    f"/projects/{self.workflow_project_id}/feedback/{feedback_id}/resolve",
                    headers=self._admin_headers(),
                    json_data={
                        "response_message": resolve_message
                    }
                )
                
                if status == 200 and resolve_data:
                    resolved_feedback = None
                    for item in resolve_data.get("project_feedback", []):
                        if item.get("id") == feedback_id:
                            resolved_feedback = item
                            break
                    
                    if resolved_feedback and resolved_feedback.get("status") == "resolved":
                        self._record_test(
                            "Admin feedback resolve",
                            True,
                            f"Feedback resolved: {resolve_message[:50]}...",
                            {"resolved_status": resolved_feedback.get("status")}
                        )
                    else:
                        self._record_test(
                            "Admin feedback resolve",
                            False,
                            "Feedback not properly resolved"
                        )
                else:
                    self._record_test(
                        "Admin feedback resolve",
                        False,
                        f"API call failed: {status}",
                        resolve_data
                    )
            else:
                self._record_test(
                    "Client feedback submission",
                    False,
                    "Feedback not found in response"
                )
        else:
            self._record_test(
                "Client feedback submission",
                False,
                f"API call failed: {status}",
                feedback_data
            )
        
        # Test client stage approval
        status, approval_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/approve-stage",
            headers=self._client_headers()
        )
        
        if status == 200 and approval_data:
            updates = approval_data.get("project_updates", [])
            approval_update = None
            for update in updates:
                if "approved" in update.get("message", "").lower():
                    approval_update = update
                    break
            
            self._record_test(
                "Client stage approval",
                approval_update is not None,
                f"Stage approval recorded: {approval_update.get('message', 'N/A') if approval_update else 'Not found'}",
                {"approval_found": approval_update is not None}
            )
        else:
            self._record_test(
                "Client stage approval",
                False,
                f"API call failed: {status}",
                approval_data
            )

    async def test_notifications(self):
        """Test 5: Notification creation (indirect testing)"""
        print("\n=== Testing Notifications ===")
        
        if not self.workflow_project_id:
            self._record_test(
                "Notifications",
                False,
                "No workflow project ID available for testing"
            )
            return
        
        # Test admin project update (should create client notification)
        update_message = f"Admin update for notification test at {datetime.now().strftime('%H:%M:%S')}"
        status, update_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/updates",
            headers=self._admin_headers(),
            json_data={
                "message": update_message,
                "visible_to_client": True
            }
        )
        
        if status == 200 and update_data:
            updates = update_data.get("project_updates", [])
            latest_update = updates[0] if updates else None
            
            if latest_update and latest_update.get("message") == update_message:
                self._record_test(
                    "Admin project update (triggers client notification)",
                    True,
                    f"Update created: {update_message[:50]}...",
                    {"update_id": latest_update.get("id"), "visible_to_client": latest_update.get("visible_to_client")}
                )
            else:
                self._record_test(
                    "Admin project update",
                    False,
                    "Update not found in response"
                )
        else:
            self._record_test(
                "Admin project update",
                False,
                f"API call failed: {status}",
                update_data
            )
        
        # Test client feedback (should create admin notification)
        feedback_message = f"Feedback for admin notification test at {datetime.now().strftime('%H:%M:%S')}"
        status, feedback_data = await self._api_call(
            "POST",
            f"/projects/{self.workflow_project_id}/feedback",
            headers=self._client_headers(),
            json_data={
                "message": feedback_message,
                "attachments": []
            }
        )
        
        if status == 200:
            self._record_test(
                "Client feedback (triggers admin notification)",
                True,
                f"Feedback submitted: {feedback_message[:50]}...",
                {"feedback_submitted": True}
            )
        else:
            self._record_test(
                "Client feedback (triggers admin notification)",
                False,
                f"API call failed: {status}",
                feedback_data
            )

    async def test_compatibility(self):
        """Test 6: Compatibility with existing project endpoints"""
        print("\n=== Testing Compatibility ===")
        
        # Test GET /api/projects/my
        status, my_projects = await self._api_call("GET", "/projects/my", headers=self._client_headers())
        
        if status == 200 and my_projects:
            project_count = len(my_projects)
            workflow_projects = [p for p in my_projects if p.get("workflow_ready")]
            legacy_projects = [p for p in my_projects if not p.get("workflow_ready")]
            
            self._record_test(
                "GET /projects/my compatibility",
                True,
                f"Found {project_count} projects ({len(workflow_projects)} workflow, {len(legacy_projects)} legacy)",
                {"total": project_count, "workflow": len(workflow_projects), "legacy": len(legacy_projects)}
            )
        else:
            self._record_test(
                "GET /projects/my compatibility",
                False,
                f"API call failed: {status}",
                my_projects
            )
        
        # Test GET /api/projects/client/{client_id} (admin access)
        # First get client ID
        client_auth_data = await self._authenticate(CLIENT_EMAIL, CLIENT_PASSWORD)
        if client_auth_data and "user" in client_auth_data:
            client_id = client_auth_data["user"]["id"]
            
            status, client_projects = await self._api_call(
                "GET", 
                f"/projects/client/{client_id}",
                headers=self._admin_headers()
            )
            
            if status == 200 and client_projects:
                self._record_test(
                    "GET /projects/client/{client_id} compatibility",
                    True,
                    f"Admin can access client projects: {len(client_projects)} projects",
                    {"client_id": client_id, "project_count": len(client_projects)}
                )
            else:
                self._record_test(
                    "GET /projects/client/{client_id} compatibility",
                    False,
                    f"API call failed: {status}",
                    client_projects
                )
        else:
            self._record_test(
                "GET /projects/client/{client_id} compatibility",
                False,
                "Could not get client ID for testing"
            )
        
        # Test project serialization (check for any serialization issues)
        if self.workflow_project_id:
            status, project_detail = await self._api_call(
                "GET",
                f"/projects/{self.workflow_project_id}",
                headers=self._client_headers()
            )
            
            if status == 200 and project_detail:
                # Check for common serialization issues
                serialization_issues = []
                
                # Check if all required fields are present and properly typed
                if not isinstance(project_detail.get("stages"), list):
                    serialization_issues.append("stages not a list")
                if not isinstance(project_detail.get("project_updates"), list):
                    serialization_issues.append("project_updates not a list")
                if not isinstance(project_detail.get("project_feedback"), list):
                    serialization_issues.append("project_feedback not a list")
                if not isinstance(project_detail.get("progress_percentage"), (int, float)):
                    serialization_issues.append("progress_percentage not numeric")
                
                self._record_test(
                    "Project serialization",
                    len(serialization_issues) == 0,
                    f"Serialization issues: {serialization_issues}" if serialization_issues else "No serialization issues found",
                    {"issues": serialization_issues}
                )
            else:
                self._record_test(
                    "Project serialization",
                    False,
                    f"Could not get project detail: {status}"
                )

    async def run_all_tests(self):
        """Run all workflow tests"""
        print("🚀 Starting SWAVE Project Delivery Workflow System Backend Testing")
        print(f"Backend URL: {BACKEND_URL}")
        print(f"Test time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')}")
        
        try:
            await self.setup()
            
            # Run all test suites
            await self.test_stage_presets()
            await self.test_workflow_project_creation()
            await self.test_stage_transitions()
            await self.test_feedback_and_approvals()
            await self.test_notifications()
            await self.test_compatibility()
            
        except Exception as e:
            print(f"❌ Test execution error: {e}")
            self._record_test("Test execution", False, str(e))
        
        finally:
            await self.cleanup()
        
        # Print summary
        self.print_summary()

    def print_summary(self):
        """Print test results summary"""
        print("\n" + "="*60)
        print("🏁 SWAVE PROJECT DELIVERY WORKFLOW SYSTEM TEST SUMMARY")
        print("="*60)
        
        passed_tests = [t for t in self.test_results if t["passed"]]
        failed_tests = [t for t in self.test_results if not t["passed"]]
        
        print(f"✅ PASSED: {len(passed_tests)}")
        print(f"❌ FAILED: {len(failed_tests)}")
        print(f"📊 TOTAL:  {len(self.test_results)}")
        
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")
        
        if passed_tests:
            print("\n✅ PASSED TESTS:")
            for test in passed_tests:
                print(f"   • {test['test']}: {test['details']}")
        
        # Overall status
        success_rate = len(passed_tests) / len(self.test_results) * 100 if self.test_results else 0
        print(f"\n🎯 SUCCESS RATE: {success_rate:.1f}%")
        
        if success_rate >= 90:
            print("🟢 WORKFLOW SYSTEM STATUS: EXCELLENT")
        elif success_rate >= 75:
            print("🟡 WORKFLOW SYSTEM STATUS: GOOD")
        elif success_rate >= 50:
            print("🟠 WORKFLOW SYSTEM STATUS: NEEDS ATTENTION")
        else:
            print("🔴 WORKFLOW SYSTEM STATUS: CRITICAL ISSUES")

async def main():
    """Main test execution"""
    tester = WorkflowTester()
    await tester.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())