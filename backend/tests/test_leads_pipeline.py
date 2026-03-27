"""
Test suite for SWAVE Leads Pipeline Feature (Iteration 62)
Tests: Pipeline stages, lost reasons, auto-qualification, invoice-to-proposal_sent automation
"""
import pytest
import requests
import os
import uuid
from datetime import datetime, timezone

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

# Pipeline stages
VALID_STATUSES = ["new", "contacted", "qualified", "proposal_sent", "converted", "lost"]
LOST_REASONS = ["no_budget", "not_ready", "ghosted"]


class TestLeadsPipeline:
    """Leads Pipeline API Tests"""
    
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
        self.created_invoice_ids = []
        
        yield
        
        # Cleanup: Delete test leads, users, and invoices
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
    
    # ===== Pipeline Stage Counts in Stats =====
    def test_stats_include_stage_counts(self):
        """Test GET /api/admin/leads/stats returns stage_counts for all pipeline stages"""
        response = self.session.get(f"{BASE_URL}/api/admin/leads/stats")
        assert response.status_code == 200, f"Stats endpoint failed: {response.text}"
        
        data = response.json()
        assert "stage_counts" in data, "Missing stage_counts field"
        
        stage_counts = data["stage_counts"]
        for status in VALID_STATUSES:
            assert status in stage_counts, f"Missing stage count for {status}"
            assert isinstance(stage_counts[status], int), f"stage_counts[{status}] should be int"
        
        print(f"✓ Stage counts: {stage_counts}")
    
    # ===== Lost Status Requires Reason =====
    def test_lost_status_without_reason_fails(self):
        """Test PUT /api/admin/leads/{lead_id} rejects lost status without lost_reason"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_LostNoReason_{unique_id}",
            "email": f"test_lostnoreason_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Try to set status to lost without reason
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "lost"
        })
        assert update_response.status_code == 400, f"Should reject lost without reason: {update_response.text}"
        assert "lost reason" in update_response.json().get("detail", "").lower()
        print("✓ Lost status without reason correctly rejected")
    
    def test_lost_status_with_valid_reason_succeeds(self):
        """Test PUT /api/admin/leads/{lead_id} accepts lost status with valid lost_reason"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_LostWithReason_{unique_id}",
            "email": f"test_lostwithreason_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Set status to lost with valid reason
        for reason in LOST_REASONS:
            update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
                "status": "lost",
                "lost_reason": reason
            })
            assert update_response.status_code == 200, f"Should accept lost with reason {reason}: {update_response.text}"
            
            # Verify the lost_reason is stored
            get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
            lead_data = get_response.json()
            assert lead_data["status"] == "lost"
            assert lead_data["lost_reason"] == reason
            
            # Reset to new for next iteration
            self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={"status": "new"})
        
        print(f"✓ Lost status with valid reasons accepted: {LOST_REASONS}")
    
    def test_lost_status_with_invalid_reason_fails(self):
        """Test PUT /api/admin/leads/{lead_id} rejects lost status with invalid lost_reason"""
        # Create a lead
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_LostInvalidReason_{unique_id}",
            "email": f"test_lostinvalidreason_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Try to set status to lost with invalid reason
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "lost",
            "lost_reason": "invalid_reason"
        })
        assert update_response.status_code == 400, f"Should reject invalid lost reason: {update_response.text}"
        print("✓ Invalid lost reason correctly rejected")
    
    # ===== Auto-Qualification via Notes =====
    def test_notes_auto_qualify_new_lead(self):
        """Test PUT /api/admin/leads/{lead_id} auto-qualifies new lead when notes are added"""
        # Create a lead (status=new)
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_AutoQualify_{unique_id}",
            "email": f"test_autoqualify_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Verify initial status is new
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["status"] == "new"
        
        # Add notes without explicit status change
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "notes": "Had a great conversation, interested in growth tier"
        })
        assert update_response.status_code == 200
        
        # Check if auto_transitioned flag is set
        update_data = update_response.json()
        assert update_data.get("auto_transitioned") == True, "Should indicate auto-transition"
        assert update_data.get("updated_status") == "qualified", "Should auto-move to qualified"
        
        # Verify lead is now qualified
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        lead_data = get_response.json()
        assert lead_data["status"] == "qualified", f"Expected qualified, got {lead_data['status']}"
        print("✓ Notes auto-qualify new lead to qualified")
    
    def test_notes_auto_qualify_contacted_lead(self):
        """Test PUT /api/admin/leads/{lead_id} auto-qualifies contacted lead when notes are added"""
        # Create a lead and set to contacted
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_AutoQualifyContacted_{unique_id}",
            "email": f"test_autoqualifycontacted_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Set to contacted first
        self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={"status": "contacted"})
        
        # Add notes without explicit status change
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "notes": "Follow-up call completed, ready to proceed"
        })
        assert update_response.status_code == 200
        
        update_data = update_response.json()
        assert update_data.get("auto_transitioned") == True
        assert update_data.get("updated_status") == "qualified"
        
        # Verify lead is now qualified
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["status"] == "qualified"
        print("✓ Notes auto-qualify contacted lead to qualified")
    
    def test_notes_do_not_auto_qualify_qualified_lead(self):
        """Test notes don't auto-qualify a lead that's already qualified or beyond"""
        # Create a lead and set to qualified
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_NoAutoQualify_{unique_id}",
            "email": f"test_noautoqualify_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Set to qualified first
        self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={"status": "qualified"})
        
        # Add notes
        update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "notes": "Additional notes"
        })
        assert update_response.status_code == 200
        
        update_data = update_response.json()
        # Should NOT auto-transition since already qualified
        assert update_data.get("auto_transitioned") != True, "Should not auto-transition qualified lead"
        
        # Verify lead is still qualified (not changed)
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["status"] == "qualified"
        print("✓ Notes do not auto-qualify already-qualified lead")
    
    # ===== Invoice Creation Auto-Moves Lead to Proposal Sent =====
    def test_invoice_creation_auto_moves_lead_to_proposal_sent(self):
        """Test creating an invoice auto-moves a matching open lead to proposal_sent"""
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_invoicepipeline_{unique_id}@example.com"
        
        # Step 1: Create a lead with this email
        create_lead_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_InvoicePipeline_{unique_id}",
            "email": test_email,
            "business_name": "Invoice Pipeline Test",
            "source": "manual"
        })
        assert create_lead_response.status_code == 200
        lead_id = create_lead_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Verify lead is new
        get_lead = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_lead.json()["status"] == "new"
        
        # Step 2: Create a client with the same email (required for invoice creation)
        create_client_response = self.session.post(f"{BASE_URL}/api/admin/clients/create", json={
            "email": test_email,
            "business_name": "Invoice Pipeline Test Business",
            "business_type": "service",
            "tier": "starter",
            "skip_onboarding": True
        })
        assert create_client_response.status_code == 200, f"Client creation failed: {create_client_response.text}"
        client_id = create_client_response.json()["user_id"]
        self.created_user_ids.append(client_id)
        
        # Step 3: Create an invoice for this client
        create_invoice_response = self.session.post(f"{BASE_URL}/api/admin/invoices", json={
            "client_id": client_id,
            "amount": 500.00,
            "currency": "XCD",
            "description": "Test invoice for pipeline automation",
            "type": "setup"
        })
        assert create_invoice_response.status_code == 200, f"Invoice creation failed: {create_invoice_response.text}"
        
        # Step 4: Verify the lead was auto-moved to proposal_sent
        get_lead_after = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        lead_data = get_lead_after.json()
        assert lead_data["status"] == "proposal_sent", f"Expected proposal_sent, got {lead_data['status']}"
        
        # Verify status_history includes the auto_invoice transition
        status_history = lead_data.get("status_history", [])
        auto_invoice_entry = next((h for h in status_history if h.get("mode") == "auto_invoice"), None)
        assert auto_invoice_entry is not None, "Should have auto_invoice entry in status_history"
        
        print("✓ Invoice creation auto-moves lead to proposal_sent")
    
    def test_invoice_does_not_move_converted_lead(self):
        """Test invoice creation does not move a lead that's already converted"""
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_invoiceconverted_{unique_id}@example.com"
        
        # Create a lead
        create_lead_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_InvoiceConverted_{unique_id}",
            "email": test_email,
            "source": "manual"
        })
        assert create_lead_response.status_code == 200
        lead_id = create_lead_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Convert the lead to client
        convert_response = self.session.post(f"{BASE_URL}/api/admin/leads/{lead_id}/convert", json={
            "tier": "starter",
            "skip_onboarding": True
        })
        assert convert_response.status_code == 200
        client_id = convert_response.json()["client_id"]
        self.created_user_ids.append(client_id)
        
        # Verify lead is converted
        get_lead = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_lead.json()["status"] == "converted"
        
        # Create an invoice
        create_invoice_response = self.session.post(f"{BASE_URL}/api/admin/invoices", json={
            "client_id": client_id,
            "amount": 500.00,
            "currency": "XCD",
            "description": "Test invoice",
            "type": "monthly"
        })
        assert create_invoice_response.status_code == 200
        
        # Verify lead is still converted (not changed)
        get_lead_after = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_lead_after.json()["status"] == "converted", "Converted lead should not be moved"
        print("✓ Invoice does not move converted lead")
    
    # ===== Status History Tracking =====
    def test_status_history_tracked(self):
        """Test status changes are tracked in status_history"""
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_History_{unique_id}",
            "email": f"test_history_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Move through pipeline stages
        stages = ["contacted", "qualified", "proposal_sent"]
        for stage in stages:
            self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={"status": stage})
        
        # Get lead and check history
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        lead_data = get_response.json()
        
        status_history = lead_data.get("status_history", [])
        assert len(status_history) >= 4, f"Expected at least 4 history entries, got {len(status_history)}"
        
        # Verify history entries have required fields
        for entry in status_history:
            assert "from" in entry or entry.get("from") is None, "Missing 'from' field"
            assert "to" in entry, "Missing 'to' field"
            assert "at" in entry, "Missing 'at' field"
            assert "mode" in entry, "Missing 'mode' field"
        
        print(f"✓ Status history tracked: {len(status_history)} entries")
    
    def test_lost_reason_in_status_history(self):
        """Test lost_reason is included in status_history when marking as lost"""
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_LostHistory_{unique_id}",
            "email": f"test_losthistory_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Mark as lost with reason
        self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "lost",
            "lost_reason": "no_budget"
        })
        
        # Get lead and check history
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        lead_data = get_response.json()
        
        status_history = lead_data.get("status_history", [])
        lost_entry = next((h for h in status_history if h.get("to") == "lost"), None)
        assert lost_entry is not None, "Should have lost entry in history"
        assert lost_entry.get("lost_reason") == "no_budget", "Lost reason should be in history"
        
        print("✓ Lost reason tracked in status history")
    
    # ===== Manual Status Transitions =====
    def test_manual_status_transitions(self):
        """Test all manual status transitions work correctly"""
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_ManualTransitions_{unique_id}",
            "email": f"test_manualtransitions_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Test each valid status transition
        for status in ["contacted", "qualified", "proposal_sent", "new", "contacted"]:
            update_response = self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
                "status": status
            })
            assert update_response.status_code == 200, f"Failed to set status to {status}"
            
            get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
            assert get_response.json()["status"] == status
        
        print("✓ All manual status transitions work")
    
    # ===== Clearing Lost Reason When Moving Away from Lost =====
    def test_lost_reason_cleared_when_status_changes(self):
        """Test lost_reason is cleared when status changes from lost to another status"""
        unique_id = str(uuid.uuid4())[:8]
        create_response = self.session.post(f"{BASE_URL}/api/admin/leads", json={
            "contact_name": f"TEST_ClearLostReason_{unique_id}",
            "email": f"test_clearlostreason_{unique_id}@example.com",
            "source": "manual"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        self.created_lead_ids.append(lead_id)
        
        # Mark as lost
        self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "lost",
            "lost_reason": "ghosted"
        })
        
        # Verify lost_reason is set
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        assert get_response.json()["lost_reason"] == "ghosted"
        
        # Move back to contacted
        self.session.put(f"{BASE_URL}/api/admin/leads/{lead_id}", json={
            "status": "contacted"
        })
        
        # Verify lost_reason is cleared
        get_response = self.session.get(f"{BASE_URL}/api/admin/leads/{lead_id}")
        lead_data = get_response.json()
        assert lead_data["status"] == "contacted"
        assert lead_data.get("lost_reason") is None, "Lost reason should be cleared"
        
        print("✓ Lost reason cleared when status changes from lost")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
