"""
Test Campaign Notifications API and Client Profile Features
Tests for Phase 1 rebuild continuation - Campaign Performance Notifications
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Get token once at module level
def get_auth_token():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    login_response = session.post(f"{BASE_URL}/api/auth/login", json={
        "email": "admin@swave.com",
        "password": "demoadmin"
    })
    if login_response.status_code == 200:
        data = login_response.json()
        # API returns access_token, not token
        return data.get("access_token") or data.get("token")
    return None

AUTH_TOKEN = get_auth_token()

@pytest.fixture
def auth_session():
    """Create authenticated session"""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {AUTH_TOKEN}"
    })
    return session


class TestCampaignNotifications:
    """Campaign Notifications API tests"""
    
    def test_get_campaign_notifications_empty(self, auth_session):
        """GET /api/campaign-notifications should return notifications array"""
        response = auth_session.get(f"{BASE_URL}/api/campaign-notifications")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data, "Response should have 'notifications' key"
        assert "unread_count" in data, "Response should have 'unread_count' key"
        assert isinstance(data["notifications"], list), "notifications should be a list"
        print(f"✓ GET /api/campaign-notifications - {len(data['notifications'])} notifications, {data['unread_count']} unread")
    
    def test_get_campaign_notifications_with_limit(self, auth_session):
        """GET /api/campaign-notifications with limit parameter"""
        response = auth_session.get(f"{BASE_URL}/api/campaign-notifications?limit=10")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data
        assert "total" in data
        print(f"✓ GET /api/campaign-notifications?limit=10 - {data['total']} total")
    
    def test_get_campaign_notifications_unread_only(self, auth_session):
        """GET /api/campaign-notifications with unread_only filter"""
        response = auth_session.get(f"{BASE_URL}/api/campaign-notifications?unread_only=true")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data
        print(f"✓ GET /api/campaign-notifications?unread_only=true - {len(data['notifications'])} unread")
    
    def test_check_campaign_performance(self, auth_session):
        """POST /api/campaign-notifications/check-performance should analyze active campaigns"""
        response = auth_session.post(f"{BASE_URL}/api/campaign-notifications/check-performance")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "status" in data, "Response should have 'status' key"
        assert "campaigns_checked" in data, "Response should have 'campaigns_checked' key"
        assert "notifications_created" in data, "Response should have 'notifications_created' key"
        assert data["status"] == "completed", f"Expected status 'completed', got {data['status']}"
        print(f"✓ POST /api/campaign-notifications/check-performance - checked {data['campaigns_checked']} campaigns, created {data['notifications_created']} notifications")
    
    def test_mark_all_read(self, auth_session):
        """POST /api/campaign-notifications/read-all should mark all as read"""
        response = auth_session.post(f"{BASE_URL}/api/campaign-notifications/read-all")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "status" in data
        assert data["status"] == "marked_all_read"
        print(f"✓ POST /api/campaign-notifications/read-all - marked {data.get('count', 0)} as read")
    
    def test_campaign_notifications_unauthorized(self):
        """GET /api/campaign-notifications without auth should return 401"""
        session = requests.Session()
        response = session.get(f"{BASE_URL}/api/campaign-notifications")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/campaign-notifications unauthorized - 401")


class TestCampaignsSection:
    """Campaigns Section API tests - verify still functional"""
    
    def test_get_campaigns(self, auth_session):
        """GET /api/campaigns should return campaigns list"""
        response = auth_session.get(f"{BASE_URL}/api/campaigns")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "campaigns" in data
        print(f"✓ GET /api/campaigns - {len(data['campaigns'])} campaigns")
    
    def test_get_campaigns_with_status_filter(self, auth_session):
        """GET /api/campaigns with status filter"""
        response = auth_session.get(f"{BASE_URL}/api/campaigns?status=active")
        assert response.status_code == 200
        print("✓ GET /api/campaigns?status=active - 200 OK")


class TestAutomationsSection:
    """Automations Section API tests - verify still functional"""
    
    def test_get_automation_rules(self, auth_session):
        """GET /api/automations/rules should return 8 seeded rules"""
        response = auth_session.get(f"{BASE_URL}/api/automations/rules")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "rules" in data
        assert len(data["rules"]) == 8, f"Expected 8 rules, got {len(data['rules'])}"
        print(f"✓ GET /api/automations/rules - {len(data['rules'])} rules")
    
    def test_get_automation_events(self, auth_session):
        """GET /api/automations/events should return events list"""
        response = auth_session.get(f"{BASE_URL}/api/automations/events")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "events" in data
        print(f"✓ GET /api/automations/events - {len(data['events'])} events")


class TestClientsSection:
    """Clients Section API tests - for Client Profile feature"""
    
    def test_get_clients(self, auth_session):
        """GET /api/admin/clients should return clients list"""
        response = auth_session.get(f"{BASE_URL}/api/admin/clients")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # API returns {"clients": [...]} or direct list
        if isinstance(data, dict):
            assert "clients" in data, "Response should have 'clients' key"
            clients = data["clients"]
        else:
            clients = data
        assert isinstance(clients, list), "clients should be a list"
        print(f"✓ GET /api/admin/clients - {len(clients)} clients")
    
    def test_get_client_details(self, auth_session):
        """GET /api/admin/clients/{id} should return client details"""
        # First get clients list
        clients_response = auth_session.get(f"{BASE_URL}/api/admin/clients")
        assert clients_response.status_code == 200
        data = clients_response.json()
        
        # API returns {"clients": [...]} or direct list
        if isinstance(data, dict):
            clients = data.get("clients", [])
        else:
            clients = data
        
        if len(clients) > 0:
            client_id = clients[0].get("id")
            response = auth_session.get(f"{BASE_URL}/api/admin/clients/{client_id}")
            assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
            
            data = response.json()
            assert "client" in data, "Response should have 'client' key"
            print(f"✓ GET /api/admin/clients/{client_id} - client details retrieved")
        else:
            pytest.skip("No clients available to test")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
