"""
Audit Trail & Change Password Feature Tests (Iteration 76)

Tests for:
- GET /api/team/audit - Owner-only audit trail endpoint
- POST /api/auth/change-password - Authenticated password change
- must_change_password flag flow for team members
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
OWNER_EMAIL = "don7.taxi@gmail.com"
OWNER_PASSWORD = "teamtest123"


class TestAuditTrailEndpoint:
    """Tests for GET /api/team/audit"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as owner before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OWNER_EMAIL,
            "password": OWNER_PASSWORD
        })
        assert response.status_code == 200, f"Owner login failed: {response.text}"
        self.owner_token = response.json()["access_token"]
        self.owner_user = response.json()["user"]
        self.headers = {"Authorization": f"Bearer {self.owner_token}"}
    
    def test_audit_returns_events_and_actor_count(self):
        """GET /api/team/audit returns {events: [...], actor_count}"""
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.headers)
        assert response.status_code == 200, f"Audit failed: {response.text}"
        
        data = response.json()
        assert "events" in data, "Missing events field"
        assert "actor_count" in data, "Missing actor_count field"
        assert isinstance(data["events"], list), "events should be a list"
        assert isinstance(data["actor_count"], int), "actor_count should be int"
        
        print(f"Audit returned {len(data['events'])} events, {data['actor_count']} actors")
    
    def test_audit_events_sorted_newest_first(self):
        """Audit events are sorted newest-first by timestamp"""
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.headers)
        assert response.status_code == 200
        
        events = response.json().get("events", [])
        if len(events) >= 2:
            # Check timestamps are in descending order
            for i in range(len(events) - 1):
                ts1 = events[i].get("timestamp", "")
                ts2 = events[i + 1].get("timestamp", "")
                assert ts1 >= ts2, f"Events not sorted: {ts1} should be >= {ts2}"
            print("Events correctly sorted newest-first")
        else:
            print(f"Only {len(events)} events, skipping sort check")
    
    def test_audit_event_structure(self):
        """Audit events include actor object with id, email, name, role_label and timestamp"""
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.headers)
        assert response.status_code == 200
        
        events = response.json().get("events", [])
        if len(events) > 0:
            event = events[0]
            
            # Check event structure
            assert "type" in event, "Event missing type"
            assert "summary" in event, "Event missing summary"
            assert "timestamp" in event, "Event missing timestamp"
            assert "actor" in event, "Event missing actor"
            
            # Check actor structure
            actor = event.get("actor", {})
            assert "id" in actor, "Actor missing id"
            assert "email" in actor, "Actor missing email"
            assert "name" in actor, "Actor missing name"
            assert "role_label" in actor, "Actor missing role_label"
            
            print(f"Event structure verified: type={event['type']}, actor={actor['email']}")
        else:
            print("No events to verify structure")
    
    def test_audit_includes_login_events(self):
        """Audit includes login events from owner and team members"""
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.headers)
        assert response.status_code == 200
        
        events = response.json().get("events", [])
        login_events = [e for e in events if e.get("type") == "login"]
        
        # Should have at least the owner's login
        assert len(login_events) >= 1, "Should have at least one login event"
        
        # Check owner login event
        owner_logins = [e for e in login_events if e.get("actor", {}).get("email") == OWNER_EMAIL]
        assert len(owner_logins) >= 1, "Should have owner login event"
        
        owner_login = owner_logins[0]
        assert owner_login["actor"]["role_label"] == "Owner", "Owner should have role_label=Owner"
        
        print(f"Found {len(login_events)} login events, including owner")


class TestAuditTrailPermissions:
    """Tests for audit trail permission restrictions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as owner and create a test team member"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OWNER_EMAIL,
            "password": OWNER_PASSWORD
        })
        assert response.status_code == 200
        self.owner_token = response.json()["access_token"]
        self.owner_headers = {"Authorization": f"Bearer {self.owner_token}"}
        
        # Create a test team member
        self.test_email = f"test.audit.perm.{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/team/invite", headers=self.owner_headers, json={
            "email": self.test_email,
            "name": "Test Audit Perm",
            "team_role": "marketing"
        })
        
        if response.status_code == 403 and "seat limit" in response.text.lower():
            pytest.skip("Seat limit reached")
        
        assert response.status_code == 200, f"Failed to create test member: {response.text}"
        data = response.json()
        self.temp_password = data["temp_password"]
        self.member_id = data["member"]["id"]
        
        # Login as team member
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.temp_password
        })
        assert login_resp.status_code == 200
        self.member_token = login_resp.json()["access_token"]
        self.member_headers = {"Authorization": f"Bearer {self.member_token}"}
    
    def teardown_method(self, method):
        """Cleanup test member"""
        try:
            requests.delete(f"{BASE_URL}/api/team/members/{self.member_id}", headers=self.owner_headers)
        except:
            pass
    
    def test_team_member_cannot_access_audit(self):
        """GET /api/team/audit rejects team members (403 owner-only)"""
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.member_headers)
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
        assert "owner" in response.text.lower(), f"Expected owner-only error: {response.text}"
        
        print("Team member correctly blocked from audit endpoint")


class TestChangePasswordEndpoint:
    """Tests for POST /api/auth/change-password"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as owner and create a test team member"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OWNER_EMAIL,
            "password": OWNER_PASSWORD
        })
        assert response.status_code == 200
        self.owner_token = response.json()["access_token"]
        self.owner_headers = {"Authorization": f"Bearer {self.owner_token}"}
        
        # Create a test team member
        self.test_email = f"test.changepw.{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/team/invite", headers=self.owner_headers, json={
            "email": self.test_email,
            "name": "Test Change Password",
            "team_role": "viewer"
        })
        
        if response.status_code == 403 and "seat limit" in response.text.lower():
            pytest.skip("Seat limit reached")
        
        assert response.status_code == 200, f"Failed to create test member: {response.text}"
        data = response.json()
        self.temp_password = data["temp_password"]
        self.member_id = data["member"]["id"]
        
        # Login as team member
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.temp_password
        })
        assert login_resp.status_code == 200
        self.member_token = login_resp.json()["access_token"]
        self.member_headers = {"Authorization": f"Bearer {self.member_token}"}
        self.member_user = login_resp.json()["user"]
    
    def teardown_method(self, method):
        """Cleanup test member"""
        try:
            requests.delete(f"{BASE_URL}/api/team/members/{self.member_id}", headers=self.owner_headers)
        except:
            pass
    
    def test_team_member_has_must_change_password_true(self):
        """After invite, team member login returns must_change_password=True"""
        assert self.member_user.get("must_change_password") == True, \
            f"Expected must_change_password=True, got {self.member_user.get('must_change_password')}"
        print("Team member correctly has must_change_password=True")
    
    def test_change_password_rejects_wrong_current(self):
        """POST /api/auth/change-password rejects wrong current_password (400)"""
        response = requests.post(f"{BASE_URL}/api/auth/change-password", 
            headers=self.member_headers,
            json={"current_password": "wrongpassword", "new_password": "newpassword123"})
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "incorrect" in response.text.lower(), f"Expected 'incorrect' in error: {response.text}"
        print("Correctly rejected wrong current password")
    
    def test_change_password_rejects_short_new(self):
        """POST /api/auth/change-password rejects new password shorter than 8 chars (400)"""
        response = requests.post(f"{BASE_URL}/api/auth/change-password",
            headers=self.member_headers,
            json={"current_password": self.temp_password, "new_password": "short"})
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "8 characters" in response.text.lower(), f"Expected '8 characters' in error: {response.text}"
        print("Correctly rejected short new password")
    
    def test_change_password_rejects_same_as_current(self):
        """POST /api/auth/change-password rejects new password equal to current (400)"""
        response = requests.post(f"{BASE_URL}/api/auth/change-password",
            headers=self.member_headers,
            json={"current_password": self.temp_password, "new_password": self.temp_password})
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "different" in response.text.lower(), f"Expected 'different' in error: {response.text}"
        print("Correctly rejected same password")
    
    def test_change_password_rejects_unauthenticated(self):
        """POST /api/auth/change-password rejects unauthenticated (401)"""
        response = requests.post(f"{BASE_URL}/api/auth/change-password",
            json={"current_password": self.temp_password, "new_password": "newpassword123"})
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("Correctly rejected unauthenticated request")
    
    def test_change_password_success_clears_flag(self):
        """POST /api/auth/change-password with correct data updates hash and sets must_change_password=False"""
        new_password = "newpassword123"
        
        # Change password
        response = requests.post(f"{BASE_URL}/api/auth/change-password",
            headers=self.member_headers,
            json={"current_password": self.temp_password, "new_password": new_password})
        
        assert response.status_code == 200, f"Change password failed: {response.text}"
        assert response.json().get("status") == "password_changed", "Expected status=password_changed"
        
        # Login with new password
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": new_password
        })
        
        assert login_resp.status_code == 200, f"Login with new password failed: {login_resp.text}"
        user = login_resp.json()["user"]
        assert user.get("must_change_password") == False, \
            f"Expected must_change_password=False after change, got {user.get('must_change_password')}"
        
        print("Password changed successfully, must_change_password=False")
    
    def test_old_password_no_longer_works(self):
        """After password change, old password no longer works"""
        new_password = "newpassword456"
        
        # Change password
        response = requests.post(f"{BASE_URL}/api/auth/change-password",
            headers=self.member_headers,
            json={"current_password": self.temp_password, "new_password": new_password})
        
        assert response.status_code == 200
        
        # Try login with old password
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.temp_password
        })
        
        assert login_resp.status_code == 401, f"Old password should fail, got {login_resp.status_code}"
        print("Old password correctly rejected after change")


class TestAuditWithTeamMemberActions:
    """Tests for audit events from team member actions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as owner and create a test team member"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OWNER_EMAIL,
            "password": OWNER_PASSWORD
        })
        assert response.status_code == 200
        self.owner_token = response.json()["access_token"]
        self.owner_headers = {"Authorization": f"Bearer {self.owner_token}"}
        self.owner_id = response.json()["user"]["id"]
        
        # Create a test team member with marketing role (can approve content)
        self.test_email = f"test.audit.action.{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/team/invite", headers=self.owner_headers, json={
            "email": self.test_email,
            "name": "Test Audit Action",
            "team_role": "marketing"
        })
        
        if response.status_code == 403 and "seat limit" in response.text.lower():
            pytest.skip("Seat limit reached")
        
        assert response.status_code == 200, f"Failed to create test member: {response.text}"
        data = response.json()
        self.temp_password = data["temp_password"]
        self.member_id = data["member"]["id"]
        
        # Login as team member
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.temp_password
        })
        assert login_resp.status_code == 200
        self.member_token = login_resp.json()["access_token"]
        self.member_headers = {"Authorization": f"Bearer {self.member_token}"}
    
    def teardown_method(self, method):
        """Cleanup test member"""
        try:
            requests.delete(f"{BASE_URL}/api/team/members/{self.member_id}", headers=self.owner_headers)
        except:
            pass
    
    def test_team_member_login_appears_in_audit(self):
        """When a team member logs in, a login event appears in the audit log"""
        # Get audit log
        response = requests.get(f"{BASE_URL}/api/team/audit", headers=self.owner_headers)
        assert response.status_code == 200
        
        events = response.json().get("events", [])
        
        # Find login event for our test member
        member_logins = [e for e in events 
                        if e.get("type") == "login" 
                        and e.get("actor", {}).get("email") == self.test_email]
        
        assert len(member_logins) >= 1, f"Should have login event for {self.test_email}"
        
        login_event = member_logins[0]
        assert login_event["actor"]["role_label"] == "Marketing", \
            f"Expected role_label=Marketing, got {login_event['actor']['role_label']}"
        
        print(f"Team member login event found: {login_event['summary']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
