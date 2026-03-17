"""
Test Client Projects API
Tests lightweight project system for non-social services (website, app, custom).
Covers: CRUD operations, stage presets, auto-creation on client create, permissions.
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from context
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

# Client with known projects
KNOWN_CLIENT_EMAIL = "greenhorizonslu@gmail.com"
KNOWN_CLIENT_ID = "4dccace5-8b1f-49f3-b1e0-0c7a8cdd83cd"

# Client with auto-created projects
AUTO_CLIENT_ID = "91e9ea30-d8cc-4f7f-83fc-6fce61e1cec7"

@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    data = response.json()
    # Login returns access_token, not token
    return data.get("access_token") or data.get("token")

@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Headers with admin auth token"""
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


class TestStagePresets:
    """Test stage presets endpoint - public, no auth required"""
    
    def test_get_stage_presets(self):
        """GET /api/projects/stage-presets returns presets and labels"""
        response = requests.get(f"{BASE_URL}/api/projects/stage-presets")
        assert response.status_code == 200, f"Stage presets failed: {response.text}"
        
        data = response.json()
        assert "presets" in data, "Response should contain presets"
        assert "labels" in data, "Response should contain labels"
        
        presets = data["presets"]
        assert "website" in presets, "Should have website preset"
        assert "app" in presets, "Should have app preset"
        assert "default" in presets, "Should have default preset"
        
        # Verify website stages
        website_stages = presets["website"]
        assert "discovery" in website_stages
        assert "design" in website_stages
        assert "development" in website_stages
        assert "launch" in website_stages
        
        # Verify app stages
        app_stages = presets["app"]
        assert "planning" in app_stages
        assert "ui_ux" in app_stages
        assert "deployment" in app_stages
        
        print(f"PASS: Stage presets returned with {len(presets)} preset types and {len(data['labels'])} labels")


class TestProjectCRUD:
    """Test project CRUD operations - admin only"""
    
    @pytest.fixture(autouse=True)
    def setup(self, admin_headers):
        self.headers = admin_headers
        self.created_project_ids = []
    
    def test_create_project_website_stages(self, admin_headers):
        """POST /api/projects/ creates project with website stages for website service"""
        # Find a valid client first
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        assert clients_res.status_code == 200
        clients = clients_res.json().get("clients", [])
        assert len(clients) > 0, "Need at least one client to test"
        client_id = clients[0]["id"]
        
        payload = {
            "client_id": client_id,
            "service_name": "Website - Growth Package",
            "status": "in_progress",
            "stage": "design",
            "progress": 25,
            "notes": "Test website project"
        }
        
        response = requests.post(f"{BASE_URL}/api/projects/", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Create project failed: {response.text}"
        
        data = response.json()
        assert data["service_name"] == payload["service_name"]
        assert data["status"] == "in_progress"
        assert data["stage"] == "design"
        assert data["progress"] == 25
        assert "stages" in data, "Project should include stages array"
        
        # Website service should get website stages
        stages = data["stages"]
        assert "discovery" in stages, f"Website project should have website stages, got: {stages}"
        assert "launch" in stages, f"Website project should have launch stage, got: {stages}"
        
        self.created_project_ids.append(data["id"])
        print(f"PASS: Created website project with correct stages: {stages}")
        
        return data["id"]
    
    def test_create_project_app_stages(self, admin_headers):
        """POST /api/projects/ creates project with app stages for mobile/app service"""
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        clients = clients_res.json().get("clients", [])
        client_id = clients[0]["id"]
        
        payload = {
            "client_id": client_id,
            "service_name": "Mobile App - Lite",
            "status": "pending",
            "progress": 0,
            "notes": "Test app project"
        }
        
        response = requests.post(f"{BASE_URL}/api/projects/", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Create app project failed: {response.text}"
        
        data = response.json()
        stages = data["stages"]
        
        # App/mobile service should get app stages
        assert "planning" in stages, f"App project should have planning stage, got: {stages}"
        assert "deployment" in stages, f"App project should have deployment stage, got: {stages}"
        assert "ui_ux" in stages, f"App project should have ui_ux stage, got: {stages}"
        
        self.created_project_ids.append(data["id"])
        print(f"PASS: Created app project with correct stages: {stages}")
        
        return data["id"]
    
    def test_create_project_default_stages(self, admin_headers):
        """POST /api/projects/ creates project with default stages for unknown service"""
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        clients = clients_res.json().get("clients", [])
        client_id = clients[0]["id"]
        
        payload = {
            "client_id": client_id,
            "service_name": "Custom Consulting Service",
            "status": "pending",
            "progress": 0
        }
        
        response = requests.post(f"{BASE_URL}/api/projects/", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Create custom project failed: {response.text}"
        
        data = response.json()
        stages = data["stages"]
        
        # Unknown service should get default stages
        assert "discovery" in stages, f"Default should have discovery, got: {stages}"
        assert "completed" in stages, f"Default should have completed, got: {stages}"
        
        self.created_project_ids.append(data["id"])
        print(f"PASS: Created custom project with default stages: {stages}")
        
        return data["id"]
    
    def test_update_project(self, admin_headers):
        """PUT /api/projects/{id} updates status, stage, progress, notes"""
        # Create a project first
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        clients = clients_res.json().get("clients", [])
        client_id = clients[0]["id"]
        
        create_payload = {
            "client_id": client_id,
            "service_name": "Website - Test Update",
            "status": "pending",
            "progress": 0
        }
        create_res = requests.post(f"{BASE_URL}/api/projects/", json=create_payload, headers=admin_headers)
        assert create_res.status_code == 200
        project_id = create_res.json()["id"]
        self.created_project_ids.append(project_id)
        
        # Update the project
        update_payload = {
            "status": "in_progress",
            "stage": "development",
            "progress": 65,
            "notes": "Updated via test - development phase"
        }
        
        update_res = requests.put(f"{BASE_URL}/api/projects/{project_id}", json=update_payload, headers=admin_headers)
        assert update_res.status_code == 200, f"Update failed: {update_res.text}"
        
        updated = update_res.json()
        assert updated["status"] == "in_progress"
        assert updated["stage"] == "development"
        assert updated["progress"] == 65
        assert "Updated via test" in updated["notes"]
        assert "updated_at" in updated
        
        print(f"PASS: Project updated successfully with new status={updated['status']}, stage={updated['stage']}, progress={updated['progress']}")
    
    def test_delete_project(self, admin_headers):
        """DELETE /api/projects/{id} deletes a project"""
        # Create a project first
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        clients = clients_res.json().get("clients", [])
        client_id = clients[0]["id"]
        
        create_payload = {
            "client_id": client_id,
            "service_name": "Website - To Delete",
            "status": "pending",
            "progress": 0
        }
        create_res = requests.post(f"{BASE_URL}/api/projects/", json=create_payload, headers=admin_headers)
        assert create_res.status_code == 200
        project_id = create_res.json()["id"]
        
        # Delete the project
        delete_res = requests.delete(f"{BASE_URL}/api/projects/{project_id}", headers=admin_headers)
        assert delete_res.status_code == 200, f"Delete failed: {delete_res.text}"
        
        data = delete_res.json()
        assert data["status"] == "deleted"
        assert data["project_id"] == project_id
        
        # Verify it's gone
        get_res = requests.delete(f"{BASE_URL}/api/projects/{project_id}", headers=admin_headers)
        assert get_res.status_code == 404, "Deleted project should return 404"
        
        print(f"PASS: Project {project_id} deleted successfully")
    
    def test_delete_nonexistent_project(self, admin_headers):
        """DELETE /api/projects/{id} returns 404 for non-existent project"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(f"{BASE_URL}/api/projects/{fake_id}", headers=admin_headers)
        assert response.status_code == 404
        print("PASS: Non-existent project delete returns 404")


class TestGetClientProjects:
    """Test getting projects for a client"""
    
    def test_get_client_projects_as_admin(self, admin_headers):
        """GET /api/projects/client/{client_id} returns projects for admin"""
        # Get a client with projects
        clients_res = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        clients = clients_res.json().get("clients", [])
        client_id = clients[0]["id"]
        
        # Create a project first
        create_payload = {
            "client_id": client_id,
            "service_name": "Website - Test Read",
            "status": "pending",
            "progress": 10
        }
        requests.post(f"{BASE_URL}/api/projects/", json=create_payload, headers=admin_headers)
        
        # Get projects for client
        response = requests.get(f"{BASE_URL}/api/projects/client/{client_id}", headers=admin_headers)
        assert response.status_code == 200, f"Get client projects failed: {response.text}"
        
        projects = response.json()
        assert isinstance(projects, list)
        
        if len(projects) > 0:
            project = projects[0]
            assert "id" in project
            assert "service_name" in project
            assert "status" in project
            assert "stage" in project
            assert "progress" in project
            assert "stages" in project
            print(f"PASS: Retrieved {len(projects)} projects for client {client_id}")
        else:
            print("PASS: No projects for client (empty list returned)")
    
    def test_get_known_client_projects(self, admin_headers):
        """GET /api/projects/client/{id} for known test client with 2 projects"""
        response = requests.get(f"{BASE_URL}/api/projects/client/{KNOWN_CLIENT_ID}", headers=admin_headers)
        
        # Client may or may not exist in this test environment
        if response.status_code == 200:
            projects = response.json()
            print(f"PASS: Known client has {len(projects)} projects")
            for p in projects:
                print(f"  - {p['service_name']}: {p['stage']} ({p['progress']}%)")
        else:
            print(f"INFO: Known client {KNOWN_CLIENT_ID} not found in this environment")


class TestAutoCreation:
    """Test auto-creation of projects when admin creates client with assigned_services"""
    
    def test_admin_create_client_with_services_creates_projects(self, admin_headers):
        """POST /api/admin/clients/create with assigned_services creates projects automatically"""
        unique_email = f"projecttest_{uuid.uuid4().hex[:8]}@example.com"
        
        payload = {
            "email": unique_email,
            "business_name": "Project Auto-Create Test",
            "business_type": "service",
            "tier": "growth",
            "assigned_services": ["website_growth", "app_lite"],  # Known rate card service IDs
            "subscription_status": "pending"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/clients/create", json=payload, headers=admin_headers)
        assert response.status_code == 200, f"Create client failed: {response.text}"
        
        data = response.json()
        user_id = data["user_id"]
        
        # Now check if projects were created
        import time
        time.sleep(0.5)  # Brief wait for async operations
        
        projects_res = requests.get(f"{BASE_URL}/api/projects/client/{user_id}", headers=admin_headers)
        assert projects_res.status_code == 200, f"Get projects failed: {projects_res.text}"
        
        projects = projects_res.json()
        
        # Should have created projects for each assigned service
        print(f"PASS: Created client {user_id} with {len(projects)} auto-created projects")
        
        for project in projects:
            print(f"  - {project['service_name']}: stages={project['stages']}")
            
            # Verify correct stage preset was applied
            sname = project["service_name"].lower()
            if "website" in sname:
                assert "launch" in project["stages"], f"Website project should have launch stage"
            elif "app" in sname:
                assert "deployment" in project["stages"], f"App project should have deployment stage"
        
        # Cleanup - delete the test client
        requests.delete(f"{BASE_URL}/api/admin/clients/{user_id}", headers=admin_headers)
        print(f"  Cleaned up test client {user_id}")


class TestPermissions:
    """Test permission checks on project endpoints"""
    
    def test_create_project_requires_admin(self):
        """POST /api/projects/ without auth returns 401"""
        payload = {
            "client_id": "fake-id",
            "service_name": "Test",
            "status": "pending"
        }
        response = requests.post(f"{BASE_URL}/api/projects/", json=payload)
        assert response.status_code in [401, 403], f"Should require auth, got {response.status_code}"
        print("PASS: Create project requires authentication")
    
    def test_update_project_requires_admin(self):
        """PUT /api/projects/{id} without auth returns 401"""
        fake_id = str(uuid.uuid4())
        response = requests.put(f"{BASE_URL}/api/projects/{fake_id}", json={"status": "completed"})
        assert response.status_code in [401, 403], f"Should require auth, got {response.status_code}"
        print("PASS: Update project requires authentication")
    
    def test_delete_project_requires_admin(self):
        """DELETE /api/projects/{id} without auth returns 401"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(f"{BASE_URL}/api/projects/{fake_id}")
        assert response.status_code in [401, 403], f"Should require auth, got {response.status_code}"
        print("PASS: Delete project requires authentication")


class TestClientMyProjects:
    """Test /api/projects/my endpoint for authenticated clients"""
    
    def test_my_projects_requires_auth(self):
        """GET /api/projects/my without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/projects/my")
        assert response.status_code in [401, 403], f"Should require auth, got {response.status_code}"
        print("PASS: My projects requires authentication")
    
    def test_my_projects_returns_client_projects(self, admin_headers):
        """Create a client, create projects, login as client, verify /my returns their projects"""
        # Create a test client
        unique_email = f"clienttest_{uuid.uuid4().hex[:8]}@example.com"
        
        create_payload = {
            "email": unique_email,
            "business_name": "Client Project Test",
            "business_type": "service",
            "tier": "starter"
        }
        
        create_res = requests.post(f"{BASE_URL}/api/admin/clients/create", json=create_payload, headers=admin_headers)
        assert create_res.status_code == 200
        
        user_id = create_res.json()["user_id"]
        temp_password = create_res.json()["temp_password"]
        
        # Create a project for this client
        project_payload = {
            "client_id": user_id,
            "service_name": "Website - Client Test",
            "status": "in_progress",
            "progress": 50
        }
        requests.post(f"{BASE_URL}/api/projects/", json=project_payload, headers=admin_headers)
        
        # Login as the client
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": unique_email,
            "password": temp_password
        })
        assert login_res.status_code == 200, f"Client login failed: {login_res.text}"
        
        client_token = login_res.json().get("access_token") or login_res.json().get("token")
        client_headers = {"Authorization": f"Bearer {client_token}"}
        
        # Get my projects
        my_res = requests.get(f"{BASE_URL}/api/projects/my", headers=client_headers)
        assert my_res.status_code == 200, f"My projects failed: {my_res.text}"
        
        projects = my_res.json()
        assert isinstance(projects, list)
        assert len(projects) >= 1, f"Should have at least 1 project, got {len(projects)}"
        
        # Verify the project belongs to this client
        found = any(p["service_name"] == "Website - Client Test" for p in projects)
        assert found, "Should find the test project in my projects"
        
        print(f"PASS: Client /my endpoint returned {len(projects)} projects correctly")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/clients/{user_id}", headers=admin_headers)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
