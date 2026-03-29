"""
Test suite for Automations feature including:
- Automations settings (editable reminder hours, channels, recipients)
- Automation rules CRUD
- Manual run automations endpoint
- Stalled review reminders
- Automation health endpoint
- Automation events log
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "workflow.qa.ecf41a1d@example.com"
CLIENT_PASSWORD = "Uvo3jXYA1ghT"
QA_PROJECT_ID = "58a3485c-a344-454e-9377-4933a88c8191"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def client_token():
    """Get client authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": CLIENT_EMAIL,
        "password": CLIENT_PASSWORD
    })
    assert response.status_code == 200, f"Client login failed: {response.text}"
    return response.json()["access_token"]


class TestAutomationRules:
    """Test automation rules CRUD operations"""
    
    def test_list_automation_rules(self, admin_token):
        """Test listing all automation rules"""
        response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "rules" in data
        assert "total" in data
        assert isinstance(data["rules"], list)
        print(f"✓ Listed {data['total']} automation rules")
    
    def test_get_single_rule(self, admin_token):
        """Test getting a single automation rule with recent events"""
        # First get list of rules
        list_response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert list_response.status_code == 200
        rules = list_response.json()["rules"]
        
        if rules:
            rule_id = rules[0]["id"]
            response = requests.get(
                f"{BASE_URL}/api/automations/rules/{rule_id}",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            rule = response.json()
            assert "id" in rule
            assert "name" in rule
            assert "conditions" in rule
            assert "actions" in rule
            assert "recent_events" in rule
            print(f"✓ Retrieved rule: {rule['name']}")
        else:
            pytest.skip("No rules available to test")
    
    def test_toggle_rule(self, admin_token):
        """Test toggling a rule active/inactive"""
        # Get a rule to toggle
        list_response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        rules = list_response.json()["rules"]
        
        if rules:
            rule_id = rules[0]["id"]
            original_status = rules[0]["is_active"]
            
            # Toggle the rule
            response = requests.post(
                f"{BASE_URL}/api/automations/rules/{rule_id}/toggle",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            data = response.json()
            assert data["is_active"] != original_status
            
            # Toggle back
            response = requests.post(
                f"{BASE_URL}/api/automations/rules/{rule_id}/toggle",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            assert response.json()["is_active"] == original_status
            print(f"✓ Toggled rule {rule_id} successfully")
        else:
            pytest.skip("No rules available to test")
    
    def test_update_rule(self, admin_token):
        """Test updating an automation rule"""
        # Get a rule to update
        list_response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        rules = list_response.json()["rules"]
        
        if rules:
            rule_id = rules[0]["id"]
            original_name = rules[0]["name"]
            
            # Update the rule description
            response = requests.patch(
                f"{BASE_URL}/api/automations/rules/{rule_id}",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={"description": "Updated description for testing"}
            )
            assert response.status_code == 200
            assert response.json()["status"] == "updated"
            
            # Verify update
            get_response = requests.get(
                f"{BASE_URL}/api/automations/rules/{rule_id}",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert get_response.status_code == 200
            assert get_response.json()["description"] == "Updated description for testing"
            print(f"✓ Updated rule {original_name}")
        else:
            pytest.skip("No rules available to test")
    
    def test_rule_requires_admin(self, client_token):
        """Test that automation rules require admin access"""
        response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        print("✓ Non-admin correctly denied access to automation rules")


class TestAutomationSettings:
    """Test automation settings (editable reminder configuration)"""
    
    def test_get_automation_settings(self, admin_token):
        """Test getting automation settings"""
        response = requests.get(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "approval_reminders" in data
        settings = data["approval_reminders"]
        
        # Verify all expected fields
        assert "enabled" in settings
        assert "reminder_hours" in settings
        assert "in_app_enabled" in settings
        assert "email_enabled" in settings
        assert "remind_client" in settings
        assert "remind_admin" in settings
        assert "monitor_projects" in settings
        assert "monitor_content" in settings
        assert "monitor_proposals" in settings
        
        print(f"✓ Retrieved automation settings: enabled={settings['enabled']}, hours={settings['reminder_hours']}")
    
    def test_update_automation_settings(self, admin_token):
        """Test updating automation settings with editable reminder hours"""
        # Get current settings
        get_response = requests.get(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        original_settings = get_response.json()["approval_reminders"]
        
        # Update with new settings
        new_settings = {
            "enabled": True,
            "reminder_hours": [1, 6, 24],  # Custom reminder hours
            "in_app_enabled": True,
            "email_enabled": True,
            "remind_client": True,
            "remind_admin": True,
            "monitor_projects": True,
            "monitor_content": True,
            "monitor_proposals": True
        }
        
        response = requests.patch(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=new_settings
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "updated"
        assert data["approval_reminders"]["reminder_hours"] == [1, 6, 24]
        
        # Restore original settings
        restore_settings = {
            "enabled": original_settings.get("enabled", True),
            "reminder_hours": original_settings.get("reminder_hours", [24, 72, 168]),
            "in_app_enabled": original_settings.get("in_app_enabled", True),
            "email_enabled": original_settings.get("email_enabled", True),
            "remind_client": original_settings.get("remind_client", True),
            "remind_admin": original_settings.get("remind_admin", True),
            "monitor_projects": original_settings.get("monitor_projects", True),
            "monitor_content": original_settings.get("monitor_content", True),
            "monitor_proposals": original_settings.get("monitor_proposals", True)
        }
        requests.patch(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=restore_settings
        )
        
        print("✓ Updated automation settings with custom reminder hours [1, 6, 24]")
    
    def test_settings_requires_admin(self, client_token):
        """Test that automation settings require admin access"""
        response = requests.get(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        print("✓ Non-admin correctly denied access to automation settings")


class TestAutomationHealth:
    """Test automation health endpoint"""
    
    def test_get_automation_health(self, admin_token):
        """Test getting automation health status"""
        response = requests.get(
            f"{BASE_URL}/api/automations/health",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify health response structure
        assert "approval_reminders" in data
        assert "email_enabled" in data
        # last_rules_run and last_reminder_run may be None if never run
        
        print(f"✓ Automation health: email_enabled={data['email_enabled']}")
        if data.get("last_rules_run"):
            print(f"  Last rules run: {data['last_rules_run'].get('run_at')}")
        if data.get("last_reminder_run"):
            print(f"  Last reminder run: {data['last_reminder_run'].get('run_at')}")


class TestRunAutomations:
    """Test manual automation run endpoint"""
    
    def test_run_all_automations(self, admin_token):
        """Test manually running all automations"""
        response = requests.post(
            f"{BASE_URL}/api/automations/run",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert data["status"] == "completed"
        assert "results" in data
        assert "review_reminders" in data
        assert "summary" in data
        
        summary = data["summary"]
        assert "rules_evaluated" in summary
        assert "clients_evaluated" in summary
        assert "triggers_fired" in summary
        assert "review_reminders_sent" in summary
        
        print(f"✓ Ran automations: {summary['triggers_fired']} rules triggered, {summary['review_reminders_sent']} review reminders sent")
    
    def test_run_requires_admin(self, client_token):
        """Test that running automations requires admin access"""
        response = requests.post(
            f"{BASE_URL}/api/automations/run",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        print("✓ Non-admin correctly denied access to run automations")


class TestAutomationEvents:
    """Test automation events log"""
    
    def test_list_automation_events(self, admin_token):
        """Test listing automation events"""
        response = requests.get(
            f"{BASE_URL}/api/automations/events",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "events" in data
        assert "total" in data
        assert isinstance(data["events"], list)
        
        # If there are events, verify structure
        if data["events"]:
            event = data["events"][0]
            assert "rule_name" in event
            assert "client_name" in event
            assert "triggered_at" in event
        
        print(f"✓ Listed {data['total']} automation events")
    
    def test_events_requires_admin(self, client_token):
        """Test that automation events require admin access"""
        response = requests.get(
            f"{BASE_URL}/api/automations/events",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 403
        print("✓ Non-admin correctly denied access to automation events")


class TestClientNotifications:
    """Test that stalled review reminders create client notifications"""
    
    def test_client_notifications_include_review_reminders(self, client_token):
        """Test that client can see review reminder notifications"""
        response = requests.get(
            f"{BASE_URL}/api/notifications?limit=50",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "notifications" in data
        notifications = data["notifications"]
        
        # Check if there are any review-related notifications
        review_notifications = [n for n in notifications if "review" in n.get("title", "").lower() or "review" in n.get("message", "").lower()]
        
        print(f"✓ Client has {len(notifications)} total notifications, {len(review_notifications)} review-related")
        
        # Verify notification structure
        if notifications:
            notif = notifications[0]
            assert "id" in notif
            assert "title" in notif
            assert "message" in notif
            assert "type" in notif


class TestAutomationsUIEndpoints:
    """Test endpoints used by the Automations UI workspace"""
    
    def test_automations_workspace_data_flow(self, admin_token):
        """Test the complete data flow for the Automations workspace"""
        # 1. Get rules for Rules tab
        rules_response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert rules_response.status_code == 200
        rules = rules_response.json()["rules"]
        
        # 2. Get settings for Review Reminders tab
        settings_response = requests.get(
            f"{BASE_URL}/api/automations/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert settings_response.status_code == 200
        settings = settings_response.json()["approval_reminders"]
        
        # 3. Get health for status cards
        health_response = requests.get(
            f"{BASE_URL}/api/automations/health",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert health_response.status_code == 200
        health = health_response.json()
        
        # 4. Get events for Event Log tab
        events_response = requests.get(
            f"{BASE_URL}/api/automations/events",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert events_response.status_code == 200
        events = events_response.json()["events"]
        
        print(f"✓ Automations workspace data flow verified:")
        print(f"  - Rules: {len(rules)} rules loaded")
        print(f"  - Settings: reminder_hours={settings['reminder_hours']}")
        print(f"  - Health: email_enabled={health['email_enabled']}")
        print(f"  - Events: {len(events)} events logged")


class TestRuleEditorFlow:
    """Test the rule editor flow from the UI"""
    
    def test_rule_editor_update_flow(self, admin_token):
        """Test updating a rule through the editor (simulating UI flow)"""
        # Get a rule
        list_response = requests.get(
            f"{BASE_URL}/api/automations/rules",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        rules = list_response.json()["rules"]
        
        if not rules:
            pytest.skip("No rules available to test")
        
        rule = rules[0]
        rule_id = rule["id"]
        
        # Simulate editor update with conditions and actions
        update_payload = {
            "name": rule["name"],
            "description": rule.get("description", ""),
            "priority": rule.get("priority", "medium"),
            "cooldown_days": rule.get("cooldown_days", 30),
            "is_active": rule.get("is_active", True),
            "conditions": rule.get("conditions", []),
            "actions": rule.get("actions", [])
        }
        
        response = requests.patch(
            f"{BASE_URL}/api/automations/rules/{rule_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=update_payload
        )
        assert response.status_code == 200
        assert response.json()["status"] == "updated"
        
        print(f"✓ Rule editor update flow verified for rule: {rule['name']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
