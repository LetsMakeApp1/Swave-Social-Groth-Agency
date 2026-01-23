"""
Test Campaign Notifications API and Client Profile Features
Tests for Phase 1 rebuild continuation - Campaign Performance Notifications
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestCampaignNotifications:
    """Campaign Notifications API tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        self.token = login_response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def test_get_campaign_notifications_empty(self):
        """GET /api/campaign-notifications should return empty array initially"""
        response = self.session.get(f"{BASE_URL}/api/campaign-notifications")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data, "Response should have 'notifications' key"
        assert "unread_count" in data, "Response should have 'unread_count' key"
        assert isinstance(data["notifications"], list), "notifications should be a list"
        print(f"✓ GET /api/campaign-notifications - {len(data['notifications'])} notifications, {data['unread_count']} unread")
    
    def test_get_campaign_notifications_with_limit(self):
        """GET /api/campaign-notifications with limit parameter"""
        response = self.session.get(f"{BASE_URL}/api/campaign-notifications?limit=10")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data
        assert "total" in data
        print(f"✓ GET /api/campaign-notifications?limit=10 - {data['total']} total")
    
    def test_get_campaign_notifications_unread_only(self):
        """GET /api/campaign-notifications with unread_only filter"""
        response = self.session.get(f"{BASE_URL}/api/campaign-notifications?unread_only=true")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data
        print(f"✓ GET /api/campaign-notifications?unread_only=true - {len(data['notifications'])} unread")
    
    def test_check_campaign_performance(self):
        """POST /api/campaign-notifications/check-performance should analyze active campaigns"""
        response = self.session.post(f"{BASE_URL}/api/campaign-notifications/check-performance")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "status" in data, "Response should have 'status' key"
        assert "campaigns_checked" in data, "Response should have 'campaigns_checked' key"
        assert "notifications_created" in data, "Response should have 'notifications_created' key"
        assert data["status"] == "completed", f"Expected status 'completed', got {data['status']}"
        print(f"✓ POST /api/campaign-notifications/check-performance - checked {data['campaigns_checked']} campaigns, created {data['notifications_created']} notifications")
    
    def test_mark_all_read(self):
        """POST /api/campaign-notifications/read-all should mark all as read"""
        response = self.session.post(f"{BASE_URL}/api/campaign-notifications/read-all")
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
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200
        self.token = login_response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def test_get_campaigns(self):
        """GET /api/campaigns should return campaigns list"""
        response = self.session.get(f"{BASE_URL}/api/campaigns")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "campaigns" in data
        print(f"✓ GET /api/campaigns - {len(data['campaigns'])} campaigns")
    
    def test_get_campaigns_with_status_filter(self):
        """GET /api/campaigns with status filter"""
        response = self.session.get(f"{BASE_URL}/api/campaigns?status=active")
        assert response.status_code == 200
        print("✓ GET /api/campaigns?status=active - 200 OK")


class TestAutomationsSection:
    """Automations Section API tests - verify still functional"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200
        self.token = login_response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def test_get_automation_rules(self):
        """GET /api/automations/rules should return 8 seeded rules"""
        response = self.session.get(f"{BASE_URL}/api/automations/rules")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "rules" in data
        assert len(data["rules"]) == 8, f"Expected 8 rules, got {len(data['rules'])}"
        print(f"✓ GET /api/automations/rules - {len(data['rules'])} rules")
    
    def test_get_automation_events(self):
        """GET /api/automations/events should return events list"""
        response = self.session.get(f"{BASE_URL}/api/automations/events")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "events" in data
        print(f"✓ GET /api/automations/events - {len(data['events'])} events")


class TestClientsSection:
    """Clients Section API tests - for Client Profile feature"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert login_response.status_code == 200
        self.token = login_response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def test_get_clients(self):
        """GET /api/admin/clients should return clients list"""
        response = self.session.get(f"{BASE_URL}/api/admin/clients")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ GET /api/admin/clients - {len(data)} clients")
        
        # Store first client ID for profile test
        if len(data) > 0:
            self.first_client_id = data[0].get("id")
            return data[0]
        return None
    
    def test_get_client_details(self):
        """GET /api/admin/clients/{id} should return client details"""
        # First get clients list
        clients_response = self.session.get(f"{BASE_URL}/api/admin/clients")
        assert clients_response.status_code == 200
        clients = clients_response.json()
        
        if len(clients) > 0:
            client_id = clients[0].get("id")
            response = self.session.get(f"{BASE_URL}/api/admin/clients/{client_id}")
            assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
            
            data = response.json()
            assert "client" in data, "Response should have 'client' key"
            print(f"✓ GET /api/admin/clients/{client_id} - client details retrieved")
        else:
            pytest.skip("No clients available to test")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
