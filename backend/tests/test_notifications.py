# Test Push Notifications Backend APIs
# Tests: GET /api/notifications, POST /api/notifications/{id}/read, 
#        POST /api/notifications/{id}/dismiss, POST /api/notifications/read-all,
#        DELETE /api/notifications/clear-all

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
CLIENT_EMAIL = "csserieux@gmail.com"
CLIENT_PASSWORD = "democlient"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


class TestNotificationAPIs:
    """Test notification system endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth tokens"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Get client token
        login_res = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert login_res.status_code == 200, f"Client login failed: {login_res.text}"
        self.client_token = login_res.json().get("access_token")
        self.client_id = login_res.json().get("user", {}).get("id")
        
        # Get admin token
        admin_res = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert admin_res.status_code == 200, f"Admin login failed: {admin_res.text}"
        self.admin_token = admin_res.json().get("access_token")
        
    def get_client_headers(self):
        return {"Authorization": f"Bearer {self.client_token}"}
    
    def get_admin_headers(self):
        return {"Authorization": f"Bearer {self.admin_token}"}
    
    # ============== GET /api/notifications ==============
    
    def test_get_notifications_success(self):
        """Test GET /api/notifications returns notifications list"""
        res = self.session.get(
            f"{BASE_URL}/api/notifications",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert "notifications" in data, "Response should have 'notifications' key"
        assert "unread_count" in data, "Response should have 'unread_count' key"
        assert "total" in data, "Response should have 'total' key"
        assert isinstance(data["notifications"], list), "notifications should be a list"
        assert isinstance(data["unread_count"], int), "unread_count should be int"
        print(f"✓ GET /api/notifications - Found {len(data['notifications'])} notifications, {data['unread_count']} unread")
    
    def test_get_notifications_unread_only(self):
        """Test GET /api/notifications?unread_only=true filters correctly"""
        res = self.session.get(
            f"{BASE_URL}/api/notifications?unread_only=true",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}"
        
        data = res.json()
        # All returned notifications should be unread
        for notif in data["notifications"]:
            assert notif.get("read") == False, "All notifications should be unread when unread_only=true"
        print(f"✓ GET /api/notifications?unread_only=true - {len(data['notifications'])} unread notifications")
    
    def test_get_notifications_with_limit(self):
        """Test GET /api/notifications?limit=5 respects limit"""
        res = self.session.get(
            f"{BASE_URL}/api/notifications?limit=5",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200
        
        data = res.json()
        assert len(data["notifications"]) <= 5, "Should respect limit parameter"
        print(f"✓ GET /api/notifications?limit=5 - Returned {len(data['notifications'])} notifications")
    
    def test_get_notifications_requires_auth(self):
        """Test GET /api/notifications requires authentication"""
        res = self.session.get(f"{BASE_URL}/api/notifications")
        assert res.status_code in [401, 403], f"Expected 401/403 without auth, got {res.status_code}"
        print("✓ GET /api/notifications requires authentication")
    
    # ============== Admin: Create test notification ==============
    
    def test_admin_send_notification(self):
        """Test admin can send notification to user"""
        res = self.session.post(
            f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
            headers=self.get_admin_headers(),
            json={
                "type": "system_alert",
                "title": "Test Notification",
                "message": f"Test notification created at {uuid.uuid4().hex[:8]}",
                "priority": "normal"
            }
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "sent", "Status should be 'sent'"
        assert "notification" in data, "Response should include notification"
        
        notif = data["notification"]
        assert notif.get("id"), "Notification should have ID"
        assert notif.get("type") == "system_alert", "Type should match"
        assert notif.get("read") == False, "New notification should be unread"
        
        # Store for later tests
        self.test_notification_id = notif["id"]
        print(f"✓ Admin sent notification: {notif['id']}")
        return notif["id"]
    
    # ============== POST /api/notifications/{id}/read ==============
    
    def test_mark_notification_read(self):
        """Test POST /api/notifications/{id}/read marks notification as read"""
        # First create a notification
        create_res = self.session.post(
            f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
            headers=self.get_admin_headers(),
            json={
                "type": "welcome",
                "title": "Test Read",
                "message": "Testing mark as read"
            }
        )
        assert create_res.status_code == 200
        notif_id = create_res.json()["notification"]["id"]
        
        # Mark as read
        res = self.session.post(
            f"{BASE_URL}/api/notifications/{notif_id}/read",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "marked_read", "Status should be 'marked_read'"
        
        # Verify by fetching notifications
        verify_res = self.session.get(
            f"{BASE_URL}/api/notifications",
            headers=self.get_client_headers()
        )
        notifications = verify_res.json()["notifications"]
        marked_notif = next((n for n in notifications if n["id"] == notif_id), None)
        if marked_notif:
            assert marked_notif["read"] == True, "Notification should be marked as read"
        
        print(f"✓ POST /api/notifications/{notif_id}/read - Marked as read")
    
    def test_mark_notification_read_not_found(self):
        """Test marking non-existent notification returns 404"""
        fake_id = str(uuid.uuid4())
        res = self.session.post(
            f"{BASE_URL}/api/notifications/{fake_id}/read",
            headers=self.get_client_headers()
        )
        assert res.status_code == 404, f"Expected 404 for non-existent notification, got {res.status_code}"
        print("✓ POST /api/notifications/{fake_id}/read - Returns 404 for non-existent")
    
    # ============== POST /api/notifications/{id}/dismiss ==============
    
    def test_dismiss_notification(self):
        """Test POST /api/notifications/{id}/dismiss dismisses notification"""
        # First create a notification
        create_res = self.session.post(
            f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
            headers=self.get_admin_headers(),
            json={
                "type": "system_alert",
                "title": "Test Dismiss",
                "message": "Testing dismiss functionality"
            }
        )
        assert create_res.status_code == 200
        notif_id = create_res.json()["notification"]["id"]
        
        # Dismiss
        res = self.session.post(
            f"{BASE_URL}/api/notifications/{notif_id}/dismiss",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "dismissed", "Status should be 'dismissed'"
        
        # Verify dismissed notification is not in list
        verify_res = self.session.get(
            f"{BASE_URL}/api/notifications",
            headers=self.get_client_headers()
        )
        notifications = verify_res.json()["notifications"]
        dismissed_notif = next((n for n in notifications if n["id"] == notif_id), None)
        assert dismissed_notif is None, "Dismissed notification should not appear in list"
        
        print(f"✓ POST /api/notifications/{notif_id}/dismiss - Notification dismissed")
    
    def test_dismiss_notification_not_found(self):
        """Test dismissing non-existent notification returns 404"""
        fake_id = str(uuid.uuid4())
        res = self.session.post(
            f"{BASE_URL}/api/notifications/{fake_id}/dismiss",
            headers=self.get_client_headers()
        )
        assert res.status_code == 404, f"Expected 404, got {res.status_code}"
        print("✓ POST /api/notifications/{fake_id}/dismiss - Returns 404 for non-existent")
    
    # ============== POST /api/notifications/read-all ==============
    
    def test_mark_all_read(self):
        """Test POST /api/notifications/read-all marks all as read"""
        # Create a few notifications first
        for i in range(2):
            self.session.post(
                f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
                headers=self.get_admin_headers(),
                json={
                    "type": "new_message",
                    "title": f"Test Message {i}",
                    "message": f"Test message {i} for read-all"
                }
            )
        
        # Mark all as read
        res = self.session.post(
            f"{BASE_URL}/api/notifications/read-all",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "marked_all_read", "Status should be 'marked_all_read'"
        assert "count" in data, "Response should include count"
        
        # Verify unread count is 0
        verify_res = self.session.get(
            f"{BASE_URL}/api/notifications",
            headers=self.get_client_headers()
        )
        assert verify_res.json()["unread_count"] == 0, "Unread count should be 0 after mark-all-read"
        
        print(f"✓ POST /api/notifications/read-all - Marked {data.get('count', 0)} as read")
    
    # ============== DELETE /api/notifications/clear-all ==============
    
    def test_clear_all_notifications(self):
        """Test DELETE /api/notifications/clear-all clears all notifications"""
        # Create some notifications first
        for i in range(2):
            self.session.post(
                f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
                headers=self.get_admin_headers(),
                json={
                    "type": "content_ready",
                    "title": f"Clear Test {i}",
                    "message": f"Test for clear-all {i}"
                }
            )
        
        # Clear all
        res = self.session.delete(
            f"{BASE_URL}/api/notifications/clear-all",
            headers=self.get_client_headers()
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "cleared", "Status should be 'cleared'"
        assert "count" in data, "Response should include count"
        
        # Verify notifications list is empty
        verify_res = self.session.get(
            f"{BASE_URL}/api/notifications",
            headers=self.get_client_headers()
        )
        assert len(verify_res.json()["notifications"]) == 0, "Notifications should be empty after clear-all"
        
        print(f"✓ DELETE /api/notifications/clear-all - Cleared {data.get('count', 0)} notifications")
    
    # ============== Notification Types ==============
    
    def test_notification_types(self):
        """Test various notification types are supported"""
        notification_types = [
            "achievement_unlocked",
            "milestone_reached",
            "content_ready",
            "payment_received",
            "welcome"
        ]
        
        for notif_type in notification_types:
            res = self.session.post(
                f"{BASE_URL}/api/admin/notifications/send?user_id={self.client_id}",
                headers=self.get_admin_headers(),
                json={
                    "type": notif_type,
                    "title": f"Test {notif_type}",
                    "message": f"Testing {notif_type} notification type"
                }
            )
            assert res.status_code == 200, f"Failed to create {notif_type} notification: {res.text}"
            
            notif = res.json()["notification"]
            assert notif["type"] == notif_type, f"Type should be {notif_type}"
            assert notif.get("icon"), f"Notification should have icon for {notif_type}"
            assert notif.get("color"), f"Notification should have color for {notif_type}"
        
        print(f"✓ All {len(notification_types)} notification types work correctly")
        
        # Cleanup
        self.session.delete(
            f"{BASE_URL}/api/notifications/clear-all",
            headers=self.get_client_headers()
        )


class TestAdminNotificationBroadcast:
    """Test admin broadcast notification endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Get admin token
        admin_res = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert admin_res.status_code == 200
        self.admin_token = admin_res.json().get("access_token")
        
        # Get client token for verification
        client_res = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert client_res.status_code == 200
        self.client_token = client_res.json().get("access_token")
        self.client_id = client_res.json().get("user", {}).get("id")
    
    def get_admin_headers(self):
        return {"Authorization": f"Bearer {self.admin_token}"}
    
    def get_client_headers(self):
        return {"Authorization": f"Bearer {self.client_token}"}
    
    def test_broadcast_to_multiple_users(self):
        """Test admin can broadcast to multiple users"""
        res = self.session.post(
            f"{BASE_URL}/api/admin/notifications/broadcast",
            headers=self.get_admin_headers(),
            json={
                "user_ids": [self.client_id],
                "type": "system_alert",
                "title": "Broadcast Test",
                "message": "Testing broadcast functionality"
            }
        )
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        
        data = res.json()
        assert data.get("status") == "broadcast_complete", "Status should be 'broadcast_complete'"
        assert data.get("sent_count") >= 1, "Should have sent at least 1 notification"
        
        print(f"✓ Admin broadcast sent to {data.get('sent_count')} users")
        
        # Cleanup
        self.session.delete(
            f"{BASE_URL}/api/notifications/clear-all",
            headers=self.get_client_headers()
        )
    
    def test_broadcast_requires_admin(self):
        """Test broadcast endpoint requires admin access"""
        res = self.session.post(
            f"{BASE_URL}/api/admin/notifications/broadcast",
            headers=self.get_client_headers(),  # Using client token
            json={
                "user_ids": [self.client_id],
                "type": "system_alert",
                "title": "Should Fail",
                "message": "This should fail"
            }
        )
        assert res.status_code == 403, f"Expected 403 for non-admin, got {res.status_code}"
        print("✓ Broadcast endpoint requires admin access")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
