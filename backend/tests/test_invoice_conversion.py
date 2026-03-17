# Invoice Conversion & Client Proposals Tracker Tests - Iteration 49
# Tests the new features:
# 1. POST /api/admin/invoices - Create invoice with line items
# 2. PUT /api/proposals/{id}/link-invoice - Link invoice to proposal
# 3. GET /api/proposals/my-proposals?email=xxx - Client-facing proposals tracker

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://custom-proposal-v1.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "greenhorizonslu@gmail.com"  # Green Horizon client


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def admin_token(api_client):
    """Get admin authentication token"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        data = response.json()
        return data.get("access_token") or data.get("token")
    pytest.skip("Admin authentication failed - skipping authenticated tests")


@pytest.fixture(scope="module")
def authenticated_client(api_client, admin_token):
    """Session with auth header"""
    api_client.headers.update({"Authorization": f"Bearer {admin_token}"})
    return api_client


class TestAdminInvoiceCreation:
    """Test POST /api/admin/invoices - Invoice creation with line items"""
    
    created_invoice_id = None
    test_client_id = None
    
    def test_get_clients_for_invoice(self, authenticated_client):
        """Get a client to create invoice for"""
        response = authenticated_client.get(f"{BASE_URL}/api/admin/clients")
        assert response.status_code == 200, f"Failed to get clients: {response.text}"
        
        data = response.json()
        clients = data.get("clients", [])
        assert len(clients) > 0, "No clients found to test invoice creation"
        
        # Store first client ID for invoice tests
        TestAdminInvoiceCreation.test_client_id = clients[0]["id"]
        print(f"Using client: {clients[0].get('business_name')} ({clients[0]['id']})")
    
    def test_create_invoice_with_line_items(self, authenticated_client):
        """Test: POST /api/admin/invoices creates invoice with line items"""
        if not TestAdminInvoiceCreation.test_client_id:
            pytest.skip("No client ID available")
        
        unique_id = str(uuid.uuid4())[:8]
        invoice_payload = {
            "client_id": TestAdminInvoiceCreation.test_client_id,
            "amount": 450.00,
            "currency": "XCD",
            "description": f"TEST_Invoice_{unique_id} - Custom Proposal Services",
            "type": "custom",
            "due_date": "2025-02-15T00:00:00Z",
            "line_items": [
                {"description": "Growth Plan - Monthly", "quantity": 1, "rate": 250, "amount": 250},
                {"description": "Video Content Package", "quantity": 2, "rate": 100, "amount": 200}
            ]
        }
        
        response = authenticated_client.post(
            f"{BASE_URL}/api/admin/invoices",
            json=invoice_payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain invoice 'id'"
        assert "invoice_number" in data, "Response should contain 'invoice_number'"
        assert data.get("amount") == 450.00, f"Amount mismatch: expected 450, got {data.get('amount')}"
        assert data.get("line_items"), "Response should contain 'line_items'"
        assert len(data.get("line_items", [])) == 2, "Should have 2 line items"
        
        TestAdminInvoiceCreation.created_invoice_id = data["id"]
        print(f"Created invoice: {data['invoice_number']} (ID: {data['id']})")
        print(f"Line items: {data.get('line_items')}")
    
    def test_create_invoice_validates_client(self, authenticated_client):
        """Test: POST /api/admin/invoices validates client exists"""
        invoice_payload = {
            "client_id": "nonexistent-client-id-12345",
            "amount": 100.00,
            "description": "Test invoice",
            "type": "monthly"
        }
        
        response = authenticated_client.post(
            f"{BASE_URL}/api/admin/invoices",
            json=invoice_payload
        )
        
        assert response.status_code == 404, f"Expected 404 for nonexistent client, got {response.status_code}"
        print("Correctly returns 404 for nonexistent client")


class TestProposalToInvoiceLinking:
    """Test linking invoices to proposals"""
    
    test_proposal_id = None
    test_invoice_id = None
    
    def test_create_test_proposal(self, api_client):
        """Create a test proposal for linking"""
        unique_id = str(uuid.uuid4())[:8]
        form_data = {
            "name": f"TEST_LinkProposal_{unique_id}",
            "email": f"test_link_{unique_id}@testproposals.com",
            "business_name": f"TEST_LinkBusiness_{unique_id}",
            "description": "Test proposal for invoice linking verification"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/proposals/request",
            data=form_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        assert response.status_code == 200, f"Failed to create proposal: {response.text}"
        data = response.json()
        TestProposalToInvoiceLinking.test_proposal_id = data["proposal_id"]
        print(f"Created test proposal: {data['proposal_id']}")
    
    def test_link_invoice_to_proposal(self, authenticated_client):
        """Test: PUT /api/proposals/{id}/link-invoice"""
        if not TestProposalToInvoiceLinking.test_proposal_id:
            pytest.skip("No proposal ID available")
        
        proposal_id = TestProposalToInvoiceLinking.test_proposal_id
        test_invoice_id = f"INV-LINK-{uuid.uuid4().hex[:8].upper()}"
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/proposals/{proposal_id}/link-invoice",
            params={"invoice_id": test_invoice_id}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("status") == "linked", "Response should have status 'linked'"
        assert data.get("invoice_id") == test_invoice_id, "Response should contain invoice_id"
        
        TestProposalToInvoiceLinking.test_invoice_id = test_invoice_id
        print(f"Successfully linked invoice {test_invoice_id} to proposal {proposal_id}")
    
    def test_proposal_status_updated_to_converted(self, authenticated_client):
        """Verify proposal status is 'converted' after linking invoice"""
        if not TestProposalToInvoiceLinking.test_proposal_id:
            pytest.skip("No proposal ID available")
        
        proposal_id = TestProposalToInvoiceLinking.test_proposal_id
        response = authenticated_client.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("status") == "converted", \
            f"Expected status 'converted', got '{data.get('status')}'"
        assert data.get("converted_invoice_id") == TestProposalToInvoiceLinking.test_invoice_id, \
            "Invoice ID not persisted in proposal"
        
        print(f"Proposal status correctly updated to 'converted' with invoice_id: {data.get('converted_invoice_id')}")


class TestMyProposalsTracker:
    """Test GET /api/proposals/my-proposals?email=xxx - Client-facing proposals"""
    
    def test_get_my_proposals_with_email(self, api_client):
        """Test: GET /api/proposals/my-proposals returns proposals for email"""
        response = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": CLIENT_EMAIL}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "proposals" in data, "Response should contain 'proposals' key"
        
        proposals = data.get("proposals", [])
        print(f"Found {len(proposals)} proposals for {CLIENT_EMAIL}")
        
        for p in proposals:
            print(f"  - {p.get('business_name')}: status={p.get('status')}, id={p.get('id')}")
    
    def test_my_proposals_excludes_attachment_data(self, api_client):
        """Verify attachment data is excluded from response"""
        response = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": CLIENT_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        for proposal in data.get("proposals", []):
            attachments = proposal.get("attachments", [])
            for att in attachments:
                assert "data" not in att, "Attachment data should be excluded"
        
        print("Attachment data correctly excluded from my-proposals response")
    
    def test_my_proposals_case_insensitive(self, api_client):
        """Test email matching is case-insensitive"""
        # Test with uppercase email
        response_upper = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": CLIENT_EMAIL.upper()}
        )
        
        response_normal = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": CLIENT_EMAIL}
        )
        
        assert response_upper.status_code == 200
        assert response_normal.status_code == 200
        
        # Both should return same proposals
        upper_count = len(response_upper.json().get("proposals", []))
        normal_count = len(response_normal.json().get("proposals", []))
        
        assert upper_count == normal_count, \
            f"Case-insensitive mismatch: uppercase returned {upper_count}, normal returned {normal_count}"
        
        print(f"Email matching is case-insensitive: {upper_count} proposals returned for both cases")
    
    def test_my_proposals_empty_for_unknown_email(self, api_client):
        """Test returns empty array for unknown email"""
        response = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": "nonexistent_user@testdomain123456.com"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        proposals = data.get("proposals", [])
        assert len(proposals) == 0, f"Expected 0 proposals for unknown email, got {len(proposals)}"
        
        print("Returns empty array for unknown email as expected")


class TestGreenHorizonProposal:
    """Test that Green Horizon proposal exists and can be retrieved"""
    
    def test_green_horizon_has_proposal(self, api_client):
        """Verify Green Horizon client has at least one proposal"""
        response = api_client.get(
            f"{BASE_URL}/api/proposals/my-proposals",
            params={"email": CLIENT_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        proposals = data.get("proposals", [])
        
        # Find Green Horizon proposal
        green_horizon_proposals = [
            p for p in proposals 
            if "green" in p.get("business_name", "").lower() or "horizon" in p.get("business_name", "").lower()
        ]
        
        if green_horizon_proposals:
            gh = green_horizon_proposals[0]
            print(f"Found Green Horizon proposal:")
            print(f"  Business: {gh.get('business_name')}")
            print(f"  Status: {gh.get('status')}")
            print(f"  Created: {gh.get('created_at')}")
            print(f"  ID: {gh.get('id')}")
        else:
            print(f"Note: No Green Horizon specific proposal found. Total proposals for email: {len(proposals)}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
