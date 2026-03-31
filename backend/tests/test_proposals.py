# Proposals API Test Suite - Custom Proposal Flow (Phase 4)
# Tests: POST /api/proposals/request, GET /api/proposals/, GET /api/proposals/{id},
# PUT /api/proposals/{id}/status, PUT /api/proposals/{id}/link-invoice

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://meta-integration-6.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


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


class TestProposalsAPI:
    """Test suite for Proposals endpoints"""
    
    created_proposal_id = None
    
    # ==================== GET /api/proposals/ ====================
    def test_list_proposals_returns_200(self, api_client):
        """Test: GET /api/proposals/ returns 200 and proper structure"""
        response = api_client.get(f"{BASE_URL}/api/proposals/")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "proposals" in data, "Response should contain 'proposals' key"
        assert "total" in data, "Response should contain 'total' key"
        assert "status_counts" in data, "Response should contain 'status_counts' key"
        
        # Verify status counts structure
        status_counts = data["status_counts"]
        assert "new" in status_counts, "status_counts should have 'new'"
        assert "reviewing" in status_counts, "status_counts should have 'reviewing'"
        assert "converted" in status_counts, "status_counts should have 'converted'"
        assert "closed" in status_counts, "status_counts should have 'closed'"
        
        print(f"Found {data['total']} proposals")
        print(f"Status counts: {status_counts}")
    
    def test_list_proposals_with_status_filter(self, api_client):
        """Test: GET /api/proposals/?status=reviewing returns filtered results"""
        response = api_client.get(f"{BASE_URL}/api/proposals/?status=reviewing")
        
        assert response.status_code == 200
        data = response.json()
        
        # All returned proposals should have 'reviewing' status
        for proposal in data.get("proposals", []):
            assert proposal.get("status") == "reviewing", \
                f"Proposal {proposal.get('id')} has status '{proposal.get('status')}', expected 'reviewing'"
        
        print(f"Found {len(data.get('proposals', []))} reviewing proposals")
    
    # ==================== POST /api/proposals/request ====================
    def test_create_proposal_success(self, api_client):
        """Test: POST /api/proposals/request creates new proposal"""
        unique_id = str(uuid.uuid4())[:8]
        
        # Using multipart/form-data as per the API spec
        form_data = {
            "name": f"TEST_User_{unique_id}",
            "email": f"test_{unique_id}@testproposals.com",
            "business_name": f"TEST_Business_{unique_id}",
            "description": "Test proposal request - need social media management and content creation services for our new product launch."
        }
        
        response = requests.post(
            f"{BASE_URL}/api/proposals/request",
            data=form_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "proposal_id" in data, "Response should contain 'proposal_id'"
        assert "status" in data, "Response should contain 'status'"
        assert data["status"] == "submitted", f"Expected status 'submitted', got '{data['status']}'"
        
        # Store for later tests
        TestProposalsAPI.created_proposal_id = data["proposal_id"]
        print(f"Created proposal: {data['proposal_id']}")
    
    def test_create_proposal_validates_required_fields(self, api_client):
        """Test: POST /api/proposals/request validates required fields"""
        # Missing required 'email' field
        form_data = {
            "name": "Test User",
            "business_name": "Test Business",
            "description": "Test description"
            # email is missing
        }
        
        response = requests.post(
            f"{BASE_URL}/api/proposals/request",
            data=form_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        # Should return 422 Unprocessable Entity for validation error
        assert response.status_code == 422, f"Expected 422 for missing email, got {response.status_code}"
        print("Validation error returned as expected for missing email")
    
    # ==================== GET /api/proposals/{proposal_id} ====================
    def test_get_proposal_details(self, api_client):
        """Test: GET /api/proposals/{id} returns proposal details"""
        if not TestProposalsAPI.created_proposal_id:
            pytest.skip("No proposal created to fetch")
        
        proposal_id = TestProposalsAPI.created_proposal_id
        response = api_client.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("id") == proposal_id, "Proposal ID should match"
        assert "name" in data, "Response should contain 'name'"
        assert "email" in data, "Response should contain 'email'"
        assert "business_name" in data, "Response should contain 'business_name'"
        assert "description" in data, "Response should contain 'description'"
        assert "status" in data, "Response should contain 'status'"
        assert "created_at" in data, "Response should contain 'created_at'"
        
        print(f"Proposal details: {data.get('business_name')} - Status: {data.get('status')}")
    
    def test_get_nonexistent_proposal_returns_404(self, api_client):
        """Test: GET /api/proposals/{invalid_id} returns 404"""
        response = api_client.get(f"{BASE_URL}/api/proposals/nonexistent-id-12345")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("404 returned as expected for non-existent proposal")
    
    # ==================== PUT /api/proposals/{proposal_id}/status ====================
    def test_update_proposal_status_to_reviewing(self, authenticated_client):
        """Test: PUT /api/proposals/{id}/status updates status to 'reviewing'"""
        if not TestProposalsAPI.created_proposal_id:
            pytest.skip("No proposal created to update")
        
        proposal_id = TestProposalsAPI.created_proposal_id
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/proposals/{proposal_id}/status",
            json={
                "status": "reviewing",
                "admin_notes": "Initial review - good fit for starter package"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("new_status") == "reviewing", f"Expected status 'reviewing', got '{data.get('new_status')}'"
        
        # Verify by fetching the proposal
        verify_response = authenticated_client.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        assert verify_response.status_code == 200
        verify_data = verify_response.json()
        assert verify_data.get("status") == "reviewing", "Status not persisted correctly"
        assert verify_data.get("admin_notes") == "Initial review - good fit for starter package"
        
        print(f"Status updated to 'reviewing' with admin notes")
    
    def test_update_proposal_status_to_closed(self, authenticated_client):
        """Test: PUT /api/proposals/{id}/status updates status to 'closed'"""
        if not TestProposalsAPI.created_proposal_id:
            pytest.skip("No proposal created to update")
        
        proposal_id = TestProposalsAPI.created_proposal_id
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/proposals/{proposal_id}/status",
            json={
                "status": "closed",
                "admin_notes": "Closed - test completed"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("new_status") == "closed"
        print("Status updated to 'closed'")
    
    def test_update_status_invalid_status_value(self, authenticated_client):
        """Test: PUT /api/proposals/{id}/status rejects invalid status"""
        if not TestProposalsAPI.created_proposal_id:
            pytest.skip("No proposal created to update")
        
        proposal_id = TestProposalsAPI.created_proposal_id
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/proposals/{proposal_id}/status",
            json={
                "status": "invalid_status"
            }
        )
        
        # Should return 422 for invalid enum value
        assert response.status_code == 422, f"Expected 422 for invalid status, got {response.status_code}"
        print("Validation error returned as expected for invalid status value")
    
    # ==================== PUT /api/proposals/{proposal_id}/link-invoice ====================
    def test_link_invoice_to_proposal(self, authenticated_client):
        """Test: PUT /api/proposals/{id}/link-invoice links invoice"""
        if not TestProposalsAPI.created_proposal_id:
            pytest.skip("No proposal created to link invoice")
        
        proposal_id = TestProposalsAPI.created_proposal_id
        test_invoice_id = f"INV-TEST-{uuid.uuid4().hex[:8].upper()}"
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/proposals/{proposal_id}/link-invoice",
            params={"invoice_id": test_invoice_id}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("status") == "linked"
        assert data.get("invoice_id") == test_invoice_id
        
        # Verify the proposal was updated
        verify_response = authenticated_client.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        verify_data = verify_response.json()
        assert verify_data.get("converted_invoice_id") == test_invoice_id
        assert verify_data.get("status") == "converted", "Status should be 'converted' after linking invoice"
        
        print(f"Invoice {test_invoice_id} linked to proposal")


class TestProposalsStatusFilters:
    """Test status filtering functionality"""
    
    def test_filter_by_new_status(self, api_client):
        """Test filtering proposals by 'new' status"""
        response = api_client.get(f"{BASE_URL}/api/proposals/?status=new")
        assert response.status_code == 200
        print(f"New proposals count: {len(response.json().get('proposals', []))}")
    
    def test_filter_by_converted_status(self, api_client):
        """Test filtering proposals by 'converted' status"""
        response = api_client.get(f"{BASE_URL}/api/proposals/?status=converted")
        assert response.status_code == 200
        print(f"Converted proposals count: {len(response.json().get('proposals', []))}")
    
    def test_filter_by_closed_status(self, api_client):
        """Test filtering proposals by 'closed' status"""
        response = api_client.get(f"{BASE_URL}/api/proposals/?status=closed")
        assert response.status_code == 200
        print(f"Closed proposals count: {len(response.json().get('proposals', []))}")


# Cleanup test data
@pytest.fixture(scope="module", autouse=True)
def cleanup_test_proposals():
    """Cleanup TEST_ prefixed proposals after tests"""
    yield
    # Note: In production, you might want to add a delete endpoint for cleanup
    # For now, test proposals are left for manual cleanup or expire naturally
    print("\nTest cleanup: Test proposals created with TEST_ prefix")
