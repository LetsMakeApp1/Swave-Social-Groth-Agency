# Phase 1 Rebuild Tests - Campaigns, Automations, Dashboard APIs
# Tests for SWAVE Growth Operating System Phase 1 rebuild

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

class TestAuth:
    """Authentication tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        return data["access_token"]
    
    def test_admin_login(self):
        """Test admin login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == "admin@swave.com"
        assert data["user"]["role"] == "admin"


class TestCampaignsAPI:
    """Campaigns API endpoint tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_list_campaigns(self, headers):
        """Test GET /api/campaigns - list all campaigns"""
        response = requests.get(f"{BASE_URL}/api/campaigns", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "campaigns" in data
        assert "total" in data
        assert isinstance(data["campaigns"], list)
    
    def test_list_campaigns_with_status_filter(self, headers):
        """Test GET /api/campaigns with status filter"""
        response = requests.get(f"{BASE_URL}/api/campaigns?status=active", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "campaigns" in data
    
    def test_list_campaigns_unauthorized(self):
        """Test GET /api/campaigns without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/campaigns")
        assert response.status_code == 401


class TestAutomationsAPI:
    """Automations API endpoint tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_list_automation_rules(self, headers):
        """Test GET /api/automations/rules - list all rules"""
        response = requests.get(f"{BASE_URL}/api/automations/rules", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "rules" in data
        assert "total" in data
        # Should have 8 seeded rules
        assert data["total"] == 8
        assert len(data["rules"]) == 8
    
    def test_automation_rules_structure(self, headers):
        """Test automation rules have correct structure"""
        response = requests.get(f"{BASE_URL}/api/automations/rules", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Check first rule structure
        rule = data["rules"][0]
        assert "id" in rule
        assert "name" in rule
        assert "description" in rule
        assert "category" in rule
        assert "conditions" in rule
        assert "actions" in rule
        assert "is_active" in rule
        assert "cooldown_days" in rule
    
    def test_automation_rules_categories(self, headers):
        """Test automation rules have expected categories"""
        response = requests.get(f"{BASE_URL}/api/automations/rules", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        categories = set(rule["category"] for rule in data["rules"])
        expected_categories = {"upgrade", "churn", "billing", "upsell", "engagement"}
        assert categories == expected_categories
    
    def test_list_automation_events(self, headers):
        """Test GET /api/automations/events - list automation events"""
        response = requests.get(f"{BASE_URL}/api/automations/events", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "events" in data
        assert "total" in data
    
    def test_automations_unauthorized(self):
        """Test GET /api/automations/rules without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/automations/rules")
        assert response.status_code == 401


class TestDashboardAPI:
    """Dashboard API endpoint tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_dashboard_full(self, headers):
        """Test GET /api/dashboard/full - get all dashboard data"""
        response = requests.get(f"{BASE_URL}/api/dashboard/full", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Check all sections are present
        assert "kpis" in data
        assert "client_health" in data
        assert "delivery_load" in data
        assert "revenue" in data
        assert "upgrade_opportunities" in data
        assert "generated_at" in data
    
    def test_dashboard_kpis(self, headers):
        """Test GET /api/dashboard/kpis - get KPIs"""
        response = requests.get(f"{BASE_URL}/api/dashboard/kpis", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Check all 5 KPIs are present
        assert "active_clients" in data
        assert "mrr" in data
        assert "new_leads" in data
        assert "pending_approvals" in data
        assert "churn_risk" in data
        
        # Check KPI structure
        assert "value" in data["active_clients"]
        assert "value" in data["mrr"]
        assert "currency" in data["mrr"]
    
    def test_dashboard_client_health(self, headers):
        """Test GET /api/dashboard/client-health - get client health panel"""
        response = requests.get(f"{BASE_URL}/api/dashboard/client-health", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "clients" in data
        assert "summary" in data
        assert "total" in data["summary"]
        assert "at_risk" in data["summary"]
        assert "healthy" in data["summary"]
    
    def test_dashboard_delivery_load(self, headers):
        """Test GET /api/dashboard/delivery-load - get delivery load panel"""
        response = requests.get(f"{BASE_URL}/api/dashboard/delivery-load", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "scheduled_this_week" in data
        assert "pending_approval" in data
        assert "urgent_approvals" in data
        assert "daily_breakdown" in data
    
    def test_dashboard_revenue(self, headers):
        """Test GET /api/dashboard/revenue - get revenue panel"""
        response = requests.get(f"{BASE_URL}/api/dashboard/revenue", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "mrr" in data
        assert "total" in data["mrr"]
        assert "by_tier" in data["mrr"]
        assert "overdue" in data
    
    def test_dashboard_upgrade_opportunities(self, headers):
        """Test GET /api/dashboard/upgrade-opportunities - get upgrade opportunities"""
        response = requests.get(f"{BASE_URL}/api/dashboard/upgrade-opportunities", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "opportunities" in data
        assert "total_count" in data
        assert "summary" in data
    
    def test_dashboard_unauthorized(self):
        """Test GET /api/dashboard/full without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/dashboard/full")
        assert response.status_code == 401


class TestSidebarNavigation:
    """Test that all sidebar tabs have corresponding API endpoints"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_clients_endpoint(self, headers):
        """Test clients endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/admin/clients", headers=headers)
        assert response.status_code == 200
    
    def test_content_endpoint(self, headers):
        """Test content endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=headers)
        assert response.status_code == 200
    
    def test_invoices_endpoint(self, headers):
        """Test invoices/billing endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=headers)
        assert response.status_code == 200
    
    def test_team_endpoint(self, headers):
        """Test team endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/admin/team", headers=headers)
        assert response.status_code == 200
    
    def test_settings_endpoint(self, headers):
        """Test settings endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/admin/settings", headers=headers)
        assert response.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
