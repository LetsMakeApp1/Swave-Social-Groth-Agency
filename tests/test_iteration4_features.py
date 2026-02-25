"""
Test Suite for SWAVE Iteration 4 Features:
1. Client Dashboard - Auto-pay toggle, Upgrade Plan, Notifications
2. Admin Settings - 6 sections (Posting Limits, System Rules, Business Info, Notifications, Payments, Branding)
"""

import pytest
import requests
import os
import json
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"
TEST_CLIENT_EMAIL = f"testclient_{datetime.now().strftime('%H%M%S')}@test.com"
TEST_CLIENT_PASSWORD = "Test123!"
TEST_CLIENT_BUSINESS = "Test Client Business"


class TestClientDashboardFeatures:
    """Test client dashboard features: auto-pay, upgrade, notifications"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Register and login a test client"""
        # First try to register
        register_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD,
            "business_name": TEST_CLIENT_BUSINESS,
            "phone": "+1234567890"
        })
        
        if register_response.status_code == 200:
            return register_response.json()["access_token"]
        elif register_response.status_code == 400:
            # User exists, try login
            login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "email": TEST_CLIENT_EMAIL,
                "password": TEST_CLIENT_PASSWORD
            })
            if login_response.status_code == 200:
                return login_response.json()["access_token"]
        
        pytest.skip("Could not create or login test client")
    
    def test_client_notifications_endpoint(self, client_token):
        """Test GET /api/client/notifications returns notifications"""
        response = requests.get(
            f"{BASE_URL}/api/client/notifications",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "notifications" in data, "Response should contain 'notifications' key"
        assert isinstance(data["notifications"], list), "Notifications should be a list"
        print(f"✓ Client notifications endpoint working - {len(data['notifications'])} notifications")
    
    def test_auto_pay_toggle_enable(self, client_token):
        """Test PUT /api/client/settings/auto-pay to enable auto-pay"""
        response = requests.put(
            f"{BASE_URL}/api/client/settings/auto-pay?enabled=true",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        assert data.get("auto_pay") == True, "auto_pay should be True"
        print("✓ Auto-pay enabled successfully")
    
    def test_auto_pay_toggle_disable(self, client_token):
        """Test PUT /api/client/settings/auto-pay to disable auto-pay"""
        response = requests.put(
            f"{BASE_URL}/api/client/settings/auto-pay?enabled=false",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        assert data.get("auto_pay") == False, "auto_pay should be False"
        print("✓ Auto-pay disabled successfully")
    
    def test_upgrade_plan_request(self, client_token):
        """Test POST /api/payments/upgrade to request plan upgrade"""
        response = requests.post(
            f"{BASE_URL}/api/payments/upgrade?tier=scale",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "upgrade_requested", f"Status should be 'upgrade_requested', got {data.get('status')}"
        assert "request_id" in data, "Response should contain request_id"
        print(f"✓ Upgrade request submitted - request_id: {data.get('request_id')}")
    
    def test_upgrade_plan_invalid_tier(self, client_token):
        """Test POST /api/payments/upgrade with invalid tier"""
        response = requests.post(
            f"{BASE_URL}/api/payments/upgrade?tier=invalid_tier",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 400, f"Expected 400 for invalid tier, got {response.status_code}"
        print("✓ Invalid tier correctly rejected")
    
    def test_dismiss_notification(self, client_token):
        """Test DELETE /api/client/notifications/{notif_id}"""
        # This should not fail even if notification doesn't exist
        response = requests.delete(
            f"{BASE_URL}/api/client/notifications/test-notif-id",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        # Should return 200 even if notification doesn't exist (graceful handling)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Notification dismiss endpoint working")


class TestAdminSettingsFeatures:
    """Test admin settings endpoints - 6 sections"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Login as admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            assert data["user"]["role"] == "admin", "User should have admin role"
            return data["access_token"]
        
        pytest.skip(f"Admin login failed: {response.status_code} - {response.text}")
    
    def test_get_admin_settings(self, admin_token):
        """Test GET /api/admin/settings returns all 6 sections"""
        response = requests.get(
            f"{BASE_URL}/api/admin/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify all 6 sections exist
        required_sections = ["posting_limits", "system_rules", "business_info", "notifications", "payment_settings", "branding"]
        for section in required_sections:
            assert section in data, f"Missing section: {section}"
        
        print(f"✓ Admin settings returned with all 6 sections: {list(data.keys())}")
        return data
    
    def test_update_posting_limits(self, admin_token):
        """Test PUT /api/admin/settings/posting_limits"""
        new_limits = {
            "starter": {"min_posts": 10, "max_posts": 15, "content_types": ["static"], "approval_mode": "manual"},
            "growth": {"min_posts": 20, "max_posts": 35, "content_types": ["static", "reels"], "approval_mode": "auto_fallback"},
            "scale": {"min_posts": 35, "max_posts": 55, "content_types": ["static", "reels", "stories", "carousels"], "approval_mode": "priority"}
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/posting_limits",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_limits
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        assert data.get("section") == "posting_limits", "Section should be 'posting_limits'"
        print("✓ Posting limits updated successfully")
    
    def test_update_system_rules(self, admin_token):
        """Test PUT /api/admin/settings/system_rules"""
        new_rules = {
            "auto_approve_enabled": False,
            "auto_approve_tiers": ["scale"],
            "max_revision_rounds": 3,
            "approval_window_hours": 48,
            "inactive_alert_days": 7,
            "media_retention_days": 60
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/system_rules",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_rules
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        print("✓ System rules updated successfully")
    
    def test_update_business_info(self, admin_token):
        """Test PUT /api/admin/settings/business_info"""
        new_info = {
            "company_name": "SWAVE Test",
            "tagline": "Growth Operating System - Test",
            "contact_email": "test@swaveservices.com",
            "contact_phone": "+1758123456",
            "address": "Castries, St. Lucia",
            "timezone": "America/St_Lucia"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/business_info",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_info
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        print("✓ Business info updated successfully")
    
    def test_update_notifications(self, admin_token):
        """Test PUT /api/admin/settings/notifications"""
        new_notifs = {
            "email_on_new_lead": True,
            "email_on_quiz_complete": False,
            "email_on_booking": True,
            "email_on_payment": True,
            "email_on_approval_request": False,
            "slack_webhook_url": "https://hooks.slack.com/test",
            "slack_enabled": True
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/notifications",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_notifs
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        print("✓ Notification settings updated successfully")
    
    def test_update_payment_settings(self, admin_token):
        """Test PUT /api/admin/settings/payment_settings"""
        new_payment = {
            "default_currency": "USD",
            "display_currencies": ["USD", "EC$"],
            "ec_to_usd_rate": 2.7,
            "stripe_enabled": True,
            "paypal_enabled": True,
            "bank_transfer_enabled": True,
            "auto_invoice_on_onboarding": False
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/payment_settings",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_payment
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        print("✓ Payment settings updated successfully")
    
    def test_update_branding(self, admin_token):
        """Test PUT /api/admin/settings/branding"""
        new_branding = {
            "primary_color": "#00ff00",
            "secondary_color": "#ff00ff",
            "accent_color": "#0000ff",
            "logo_url": "https://example.com/logo.png",
            "favicon_url": "https://example.com/favicon.ico"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/branding",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=new_branding
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "updated", "Status should be 'updated'"
        print("✓ Branding settings updated successfully")
    
    def test_update_invalid_section(self, admin_token):
        """Test PUT /api/admin/settings/{invalid_section} returns 400"""
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/invalid_section",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json={"test": "data"}
        )
        
        assert response.status_code == 400, f"Expected 400 for invalid section, got {response.status_code}"
        print("✓ Invalid section correctly rejected")
    
    def test_reset_settings(self, admin_token):
        """Test POST /api/admin/settings/reset"""
        response = requests.post(
            f"{BASE_URL}/api/admin/settings/reset",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("status") == "reset", "Status should be 'reset'"
        assert "settings" in data, "Response should contain 'settings'"
        
        # Verify defaults are restored
        settings = data["settings"]
        assert settings["posting_limits"]["starter"]["min_posts"] == 8, "Starter min_posts should be reset to 8"
        assert settings["branding"]["primary_color"] == "#00d4aa", "Primary color should be reset to default"
        print("✓ Settings reset to defaults successfully")
    
    def test_verify_settings_persisted(self, admin_token):
        """Verify settings changes are persisted after update"""
        # First update a setting
        test_branding = {
            "primary_color": "#123456",
            "secondary_color": "#654321",
            "accent_color": "#abcdef",
            "logo_url": "",
            "favicon_url": ""
        }
        
        update_response = requests.put(
            f"{BASE_URL}/api/admin/settings/branding",
            headers={"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"},
            json=test_branding
        )
        assert update_response.status_code == 200
        
        # Then GET to verify persistence
        get_response = requests.get(
            f"{BASE_URL}/api/admin/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert get_response.status_code == 200
        
        data = get_response.json()
        assert data["branding"]["primary_color"] == "#123456", "Branding change should be persisted"
        print("✓ Settings changes are persisted correctly")
        
        # Reset back to defaults
        requests.post(
            f"{BASE_URL}/api/admin/settings/reset",
            headers={"Authorization": f"Bearer {admin_token}"}
        )


class TestAdminSettingsAuthorization:
    """Test that admin settings require admin role"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get a non-admin client token"""
        # Register a new client
        email = f"nonadmin_{datetime.now().strftime('%H%M%S')}@test.com"
        register_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": email,
            "password": "Test123!",
            "business_name": "Non-Admin Test"
        })
        
        if register_response.status_code == 200:
            return register_response.json()["access_token"]
        
        pytest.skip("Could not create test client")
    
    def test_non_admin_cannot_get_settings(self, client_token):
        """Non-admin users should get 403 when accessing admin settings"""
        response = requests.get(
            f"{BASE_URL}/api/admin/settings",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
        print("✓ Non-admin correctly denied access to GET settings")
    
    def test_non_admin_cannot_update_settings(self, client_token):
        """Non-admin users should get 403 when updating admin settings"""
        response = requests.put(
            f"{BASE_URL}/api/admin/settings/branding",
            headers={"Authorization": f"Bearer {client_token}", "Content-Type": "application/json"},
            json={"primary_color": "#000000"}
        )
        
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
        print("✓ Non-admin correctly denied access to PUT settings")
    
    def test_non_admin_cannot_reset_settings(self, client_token):
        """Non-admin users should get 403 when resetting admin settings"""
        response = requests.post(
            f"{BASE_URL}/api/admin/settings/reset",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
        print("✓ Non-admin correctly denied access to reset settings")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
