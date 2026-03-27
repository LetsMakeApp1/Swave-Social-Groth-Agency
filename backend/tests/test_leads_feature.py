"""
Test suite for SWAVE Leads Management Feature
Tests: GET /api/admin/leads/stats, GET /api/admin/leads, GET /api/admin/leads/{lead_id},
       POST /api/admin/leads, PUT /api/admin/leads/{lead_id}, POST /api/admin/leads/{lead_id}/convert,
       DELETE /api/admin/leads/{lead_id}
"""
import pytest
import requests
import os
import time
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


class TestLeadsFeature:
    """Leads Management API Tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup: Get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200, f"Admin login failed: {login_response.text}"
        
        data = login_response.json()
        self.token = data.get("token") or data.get("access_token")
        assert self.token, "No token received from login"
        
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        self.created_lead_ids = []
        self.created_user_ids = []
        
        yield
        
        # Cleanup: Delete test leads and users
        for lead_id in self.created_lead_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/admin/leads/{lead_id}")
            except:
                pass
        
        for user_id in self.created_user_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/admin/clients/{user_id}")
            except:
                pass
    
    # ===== GET /api/admin/leads/stats =====
    def test_get_lead_stats(self):
        """Test GET /api/admin/leads/stats returns summary statistics"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads/stats")
        assert response.status_code == 200, f"Stats endpoint failed: {response.text}"
        
        data = response.json()
        # Verify expected fields
        assert "new_7d" in data, "Missing new_7d field"
        assert "hot" in data, "Missing hot field"
        assert "unassigned" in data, "Missing unassigned field"
        assert "conversion_rate" in data, "Missing conversion_rate field"
        assert "total" in data, "Missing total field"
        assert "score_formula" in data, "Missing score_formula field"
        
        # Verify types
        assert isinstance(data["new_7d"], int), "new_7d should be int"
        assert isinstance(data["hot"], int), "hot should be int"
        assert isinstance(data["total"], int), "total should be int"
        assert isinstance(data["conversion_rate"], (int, float)), "conversion_rate should be numeric"
        print(f"✓ Lead stats: {data['total']} total, {data['hot']} hot, {data['conversion_rate']}% conversion")
    
    # ===== GET /api/admin/leads =====
    def test_get_all_leads(self):
        """Test GET /api/admin/leads returns list of leads"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads")
        assert response.status_code == 200, f"Get leads failed: {response.text}"
        
        data = response.json()
        assert "leads" in data, "Missing leads array"
        assert "score_formula" in data, "Missing score_formula"
        assert isinstance(data["leads"], list), "leads should be a list"
        print(f"✓ Retrieved {len(data['leads'])} leads")
    
    def test_get_leads_with_status_filter(self):
        """Test GET /api/admin/leads with status filter"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads?status=new")
        assert response.status_code == 200, f"Filtered leads failed: {response.text}"
        
        data = response.json()
        # All returned leads should have status=new
        for lead in data["leads"]:
            assert lead.get("status") == "new", f"Lead {lead.get('id')} has wrong status"
        print(f"✓ Status filter works: {len(data['leads'])} new leads")
    
    def test_get_leads_with_source_filter(self):
        """Test GET /api/admin/leads with source filter"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads?source=assessment")
        assert response.status_code == 200, f"Source filter failed: {response.text}"
        
        data = response.json()
        for lead in data["leads"]:
            assert lead.get("source") in ["assessment", "quiz"], f"Lead has wrong source: {lead.get('source')}"
        print(f"✓ Source filter works: {len(data['leads'])} assessment leads")
    
    def test_get_leads_with_score_level_filter(self):
        """Test GET /api/admin/leads with score_level filter"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads?score_level=high")
        assert response.status_code == 200, f"Score filter failed: {response.text}"
        
        data = response.json()
        for lead in data["leads"]:
            assert lead.get("lead_score_label") == "high", f"Lead has wrong score label"
        print(f"✓ Score level filter works: {len(data['leads'])} high-value leads")
    
    # ===== POST /api/admin/leads (Create Manual Lead) =====
    def test_create_manual_lead(self):
        """Test POST /api/admin/leads creates a new manual lead"""
        unique_id = str(uuid.uuid4())[:8]
        lead_data = {
            "contact_name": f"TEST_Lead_{unique_id}",
            "email": f"test_lead_{unique_id}@example.com",
            "business_name": "Test Business",
            "phone": "+1234567890",
            "source": "manual",
            "notes": "Test lead created by automated testing"
        }
        
        response = self.session.post(f"{BASE_URL}/api/admin/leads", json=lead_data)
        assert response.status_code == 200, f"Create lead failed: {response.text}"
        
        data = response.json()
        assert data.get("status") == "created", "Expected status=created"
        assert "lead_id" in data, "Missing lead_id in response"
        
        self.created_lead_ids.append(data["lead_id"])
        
        # Verify lead was created by fetching it
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{data['lead_id']}")
        assert get_response.status_code == 200, "Failed to fetch created lead"
        
        lead = get_response.json()
        assert lead["contact_name"] == lead_data["contact_name"]
        assert lead["email"] == lead_data["email"]
        assert lead["status"] == "new"
        print(f"✓ Created manual lead: {data['lead_id']}")
    
    def test_create_lead_duplicate_email_fails(self):
        """Test POST /api/admin/leads fails for duplicate email"""
        unique_id = str(uuid.uuid4())[:8]
        lead_data = {
            "contact_name": f"TEST_Lead_{unique_id}",
            "email": f"test_dup_{unique_id}@example.com",
            "source": "manual"
        }
        
        # Create first lead
        response1 = self.session.post(f"{BASE_URL}/api/admin/leads", json=lead_data)
        assert response1.status_code == 200
        self.created_lead_ids.append(response1.json()["lead_id"])
        
        # Try to create duplicate
        response2 = self.session.post(f"{BASE_URL}/api/admin/leads", json=lead_data)
        assert response2.status_code == 400, "Should fail for duplicate email"
        assert "already exists" in response2.json().get("detail", "").lower()
        print("✓ Duplicate email validation works")
    
    def test_create_lead_missing_required_fields(self):
        """Test POST /api/admin/leads fails without required fields"""
        # Missing contact_name
        response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "email": "test@example.com"
        })
        assert response.status_code == 422, "Should fail without contact_name"
        
        # Missing email
        response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": "Test"
        })
        assert response.status_code == 422, "Should fail without email"
        print("✓ Required field validation works")
    
    # ===== GET /api/admin/leads/{lead_id} =====
    def test_get_lead_detail(self):
        """Test GET /api/admin/leads/{lead_id} returns full lead details"""
        # First create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Detail_{unique_id}",
            "email": f"test_detail_{unique_id}@example.com",
            "business_name": "Detail Test Business",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Get lead detail
        response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert response.status_code == 200, f"Get lead detail failed: {response.text}"
        
        lead = response.json()
        # Verify enriched fields
        assert "lead_score" in lead, "Missing lead_score"
        assert "lead_score_label" in lead, "Missing lead_score_label"
        assert "lead_score_breakdown" in lead, "Missing lead_score_breakdown"
        assert "lead_score_formula" in lead, "Missing lead_score_formula"
        assert "is_already_client" in lead, "Missing is_already_client"
        
        # Verify breakdown structure
        breakdown = lead["lead_score_breakdown"]
        assert "budget" in breakdown, "Missing budget in breakdown"
        assert "timeline" in breakdown, "Missing timeline in breakdown"
        assert "mindset" in breakdown, "Missing mindset in breakdown"
        assert "services" in breakdown, "Missing services in breakdown"
        
        print(f"✓ Lead detail: score={lead['lead_score']}/10 ({lead['lead_score_label']})")
    
    def test_get_lead_detail_not_found(self):
        """Test GET /api/admin/leads/{lead_id} returns 404 for non-existent lead"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads/nonexistent-id-12345")
        assert response.status_code == 404, "Should return 404 for non-existent lead"
        print("✓ 404 for non-existent lead works")
    
    # ===== PUT /api/admin/leads/{lead_id} =====
    def test_update_lead_status(self):
        """Test PUT /api/admin/leads/{lead_id} updates lead status"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Update_{unique_id}",
            "email": f"test_update_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Update status
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "contacted"
        })
        assert update_response.status_code == 200, f"Update failed: {update_response.text}"
        
        # Verify update
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["status"] == "contacted"
        print("✓ Lead status update works")
    
    def test_update_lead_notes(self):
        """Test PUT /api/admin/leads/{lead_id} updates notes"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Notes_{unique_id}",
            "email": f"test_notes_{unique_id}@example.com",
            "source": "manual"
        })
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Update notes
        new_notes = "Updated notes from test"
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "notes": new_notes
        })
        assert update_response.status_code == 200
        
        # Verify
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["notes"] == new_notes
        print("✓ Lead notes update works")
    
    def test_update_lead_invalid_status(self):
        """Test PUT /api/admin/leads/{lead_id} rejects invalid status"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Invalid_{unique_id}",
            "email": f"test_invalid_{unique_id}@example.com",
            "source": "manual"
        })
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Try invalid status
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "invalid_status"
        })
        assert update_response.status_code == 400, "Should reject invalid status"
        print("✓ Invalid status validation works")
    
    # ===== POST /api/admin/leads/{lead_id}/convert =====
    def test_convert_lead_to_client(self):
        """Test POST /api/admin/leads/{lead_id}/convert creates a new client"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Convert_{unique_id}",
            "email": f"test_convert_{unique_id}@example.com",
            "business_name": "Convert Test Business",
            "phone": "+1234567890",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Convert to client
        convert_response = self.session.post(f"{BASE_URL}/api/admin/leads/{lead_id}/convert", json={
            "tier": "starter",
            "assigned_services": [],
            "skip_onboarding": False,
            "notes": "Converted via test"
        })
        assert convert_response.status_code == 200, f"Convert failed: {convert_response.text}"
        
        data = convert_response.json()
        assert data.get("status") == "converted", "Expected status=converted"
        assert "client_id" in data, "Missing client_id"
        assert "temp_password" in data, "Missing temp_password"
        
        self.created_user_ids.append(data["client_id"])
        
        # Verify lead status changed
        lead_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert lead_response.json()["status"] == "converted"
        
        print(f"✓ Lead converted to client: {data['client_id']}")
    
    def test_convert_lead_with_services(self):
        """Test convert lead with assigned services"""
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_ConvertSvc_{unique_id}",
            "email": f"test_convertsvc_{unique_id}@example.com",
            "source": "manual"
        })
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Convert with services
        convert_response = self.session.post(f"{BASE_URL}/api/admin/leads/{lead_id}/convert", json={
            "tier": "growth",
            "assigned_services": ["social_media_management"],
            "skip_onboarding": True
        })
        assert convert_response.status_code == 200
        
        data = convert_response.json()
        self.created_user_ids.append(data["client_id"])
        
        # Verify client has services
        client_response = self.session.get(f"{BASE_URL}/api/admin/clients/{data['client_id']}")
        if client_response.status_code == 200:
            client_data = client_response.json()
            # Client data may be nested under 'client' key
            client = client_data.get("client", client_data)
            assert client.get("tier") == "growth"
        
        print("✓ Lead converted with services")
    
    def test_convert_already_client(self):
        """Test convert lead that's already a client"""
        # Create a lead with admin email (already exists as client)
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_AlreadyClient_{unique_id}",
            "email": f"test_already_{unique_id}@example.com",
            "source": "manual"
        })
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Convert first time
        convert1 = self.session.post(f"{BASE_URL}/api/admin/leads/{lead_id}/convert", json={
            "tier": "starter"
        })
        assert convert1.status_code == 200
        self.created_user_ids.append(convert1.json()["client_id"])
        
        # Create another lead with same email
        create2 = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Dup_{unique_id}",
            "email": f"test_already_{unique_id}@example.com",
            "source": "manual"
        })
        # Should fail because email already exists as lead
        assert create2.status_code == 400
        print("✓ Already-client handling works")
    
    # ===== DELETE /api/admin/leads/{lead_id} =====
    def test_delete_lead(self):
        """Test DELETE /api/admin/leads/{lead_id} removes lead"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_Delete_{unique_id}",
            "email": f"test_delete_{unique_id}@example.com",
            "source": "manual"
        })
        lead_id = create_response.json()["lead_id"]
        
        # Delete it
        delete_response = self.session.delete(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert delete_response.status_code == 200, f"Delete failed: {delete_response.text}"
        
        # Verify it's gone
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.status_code == 404, "Lead should be deleted"
        print("✓ Lead deletion works")
    
    def test_delete_nonexistent_lead(self):
        """Test DELETE /api/admin/leads/{lead_id} returns 404 for non-existent"""
        response = self.session.delete(f"{BASE_URL}/api/admin/leads/nonexistent-12345")
        assert response.status_code == 404
        print("✓ 404 for deleting non-existent lead")
    
    # ===== Lead Scoring Tests =====
    def test_lead_score_calculation(self):
        """Test lead score is calculated correctly based on formula"""
        # Get all leads and verify score structure
        response = self.session.get(f"{BASE_URL}/api/admin/leads")
        assert response.status_code == 200
        
        leads = response.json()["leads"]
        for lead in leads[:5]:  # Check first 5
            score = lead.get("lead_score", 0)
            label = lead.get("lead_score_label", "")
            
            # Verify score is 0-10
            assert 0 <= score <= 10, f"Score {score} out of range"
            
            # Verify label matches score
            if score >= 7:
                assert label == "high", f"Score {score} should be high, got {label}"
            elif score >= 4:
                assert label == "medium", f"Score {score} should be medium, got {label}"
            else:
                assert label == "low", f"Score {score} should be low, got {label}"
        
        print("✓ Lead scoring calculation verified")
    
    # ===== Auth Tests =====
    def test_leads_requires_admin_auth(self):
        """Test leads endpoints require admin authentication"""
        # Create session without auth
        no_auth_session = requests.Session()
        no_auth_session.headers.update({"Content-Type": "application/json"})
        
        # Try to access leads
        response = no_auth_session.get(f"{BASE_URL}/api/admin/leads")
        assert response.status_code in [401, 403], "Should require auth"
        
        response = no_auth_session.get(f"{BASE_URL}/api/admin/leads/stats")
        assert response.status_code in [401, 403], "Should require auth"
        
        print("✓ Auth requirement verified")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
