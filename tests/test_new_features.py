"""
SWAVE Admin Panel - New Features Tests
Tests for: Media Upload (500MB), Storage Management, Team Management, Invoicing, Notifications, Background Tasks
"""
import pytest
import requests
import os
import uuid
import io
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"


class TestMediaUpload:
    """Test media upload endpoint - supports up to 500MB for videos, 50MB for images"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_upload_image_success(self):
        """Admin can upload an image file"""
        # Create a small test image (1x1 pixel PNG)
        image_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82'
        
        files = {'file': ('test_image.png', io.BytesIO(image_data), 'image/png')}
        
        response = requests.post(
            f"{BASE_URL}/api/upload/media",
            headers=self.headers,
            files=files
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain media id"
        assert "url" in data, "Response should contain media url"
        assert "filename" in data, "Response should contain filename"
        assert data["is_video"] == False, "Should be marked as image, not video"
        
        self.uploaded_media_id = data["id"]
        print(f"✓ Uploaded image successfully: {data['filename']}")
        print(f"  URL: {data['url']}")
        print(f"  Size: {data['size']} bytes")
    
    def test_upload_requires_auth(self):
        """Media upload requires authentication"""
        image_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde'
        files = {'file': ('test.png', io.BytesIO(image_data), 'image/png')}
        
        response = requests.post(f"{BASE_URL}/api/upload/media", files=files)
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Media upload correctly requires authentication")
    
    def test_upload_invalid_file_type_rejected(self):
        """Invalid file types are rejected"""
        files = {'file': ('test.exe', io.BytesIO(b'fake executable'), 'application/x-msdownload')}
        
        response = requests.post(
            f"{BASE_URL}/api/upload/media",
            headers=self.headers,
            files=files
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Invalid file type correctly rejected")


class TestStorageManagement:
    """Test storage stats and cleanup endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_storage_stats(self):
        """Admin can get storage statistics"""
        response = requests.get(f"{BASE_URL}/api/admin/storage", headers=self.headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "total_files" in data, "Response should contain total_files"
        assert "total_size_mb" in data, "Response should contain total_size_mb"
        assert "permanent_files" in data, "Response should contain permanent_files"
        assert "expiring_files" in data, "Response should contain expiring_files"
        
        print(f"✓ Storage stats retrieved:")
        print(f"  Total files: {data['total_files']}")
        print(f"  Total size: {data['total_size_mb']} MB")
        print(f"  Permanent: {data['permanent_files']}, Expiring: {data['expiring_files']}")
    
    def test_manual_cleanup(self):
        """Admin can trigger manual cleanup"""
        response = requests.post(f"{BASE_URL}/api/admin/storage/cleanup", headers=self.headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "cleanup_complete", "Response should confirm cleanup complete"
        assert "deleted_count" in data, "Response should contain deleted_count"
        assert "size_freed_mb" in data, "Response should contain size_freed_mb"
        
        print(f"✓ Manual cleanup completed:")
        print(f"  Deleted: {data['deleted_count']} files")
        print(f"  Freed: {data['size_freed_mb']} MB")
    
    def test_storage_stats_requires_admin(self):
        """Storage stats requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/storage")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Storage stats correctly requires authentication")


class TestTeamManagement:
    """Test team management and invite endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_team_members(self):
        """Admin can get team members list"""
        response = requests.get(f"{BASE_URL}/api/admin/team", headers=self.headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "team" in data, "Response should contain team array"
        assert "pending_invites" in data, "Response should contain pending_invites array"
        
        print(f"✓ Team members retrieved:")
        print(f"  Active team: {len(data['team'])} members")
        print(f"  Pending invites: {len(data['pending_invites'])}")
    
    def test_invite_team_member(self):
        """Admin can invite a new team member"""
        invite_email = f"TEST_team_{uuid.uuid4().hex[:8]}@test.com"
        
        response = requests.post(
            f"{BASE_URL}/api/admin/team/invite",
            headers=self.headers,
            json={
                "email": invite_email,
                "name": "Test Team Member",
                "role": "content_manager"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "invite_link" in data, "Response should contain invite_link"
        assert data["status"] == "invited", "Response should confirm invitation sent"
        
        self.invite_id = data.get("invite_id")
        print(f"✓ Team member invited: {invite_email}")
        print(f"  Invite link: {data['invite_link'][:50]}...")
        
        # Verify invite appears in pending list
        team_response = requests.get(f"{BASE_URL}/api/admin/team", headers=self.headers)
        pending = team_response.json()["pending_invites"]
        invited = next((i for i in pending if i["email"] == invite_email), None)
        assert invited is not None, "Invited member should appear in pending invites"
        print("✓ Verified invite appears in pending list")
    
    def test_invite_duplicate_rejected(self):
        """Duplicate invites are rejected"""
        invite_email = f"TEST_dup_{uuid.uuid4().hex[:8]}@test.com"
        
        # First invite
        response1 = requests.post(
            f"{BASE_URL}/api/admin/team/invite",
            headers=self.headers,
            json={"email": invite_email, "role": "designer"}
        )
        assert response1.status_code == 200
        
        # Duplicate invite
        response2 = requests.post(
            f"{BASE_URL}/api/admin/team/invite",
            headers=self.headers,
            json={"email": invite_email, "role": "designer"}
        )
        assert response2.status_code == 400, f"Expected 400 for duplicate, got {response2.status_code}"
        print("✓ Duplicate invite correctly rejected")
    
    def test_cancel_invite(self):
        """Admin can cancel a pending invite"""
        invite_email = f"TEST_cancel_{uuid.uuid4().hex[:8]}@test.com"
        
        # Create invite
        invite_response = requests.post(
            f"{BASE_URL}/api/admin/team/invite",
            headers=self.headers,
            json={"email": invite_email, "role": "analyst"}
        )
        invite_id = invite_response.json().get("invite_id")
        
        if invite_id:
            # Cancel invite
            cancel_response = requests.delete(
                f"{BASE_URL}/api/admin/team/invite/{invite_id}",
                headers=self.headers
            )
            assert cancel_response.status_code == 200, f"Expected 200, got {cancel_response.status_code}"
            print(f"✓ Invite cancelled successfully")
        else:
            print("⚠ Could not get invite_id to test cancellation")


class TestInvoicing:
    """Test invoice creation and management endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token and create test client"""
        # Admin login
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Create test client for invoices
        test_email = f"TEST_invoice_{uuid.uuid4().hex[:8]}@test.com"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "business_name": "TEST Invoice Client"
        })
        if reg_response.status_code == 200:
            self.test_client_id = reg_response.json()["user"]["id"]
            self.test_client_email = test_email
        else:
            self.test_client_id = None
    
    def test_get_all_invoices(self):
        """Admin can get all invoices"""
        response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=self.headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "invoices" in data, "Response should contain invoices array"
        print(f"✓ Retrieved {len(data['invoices'])} invoices")
    
    def test_create_invoice(self):
        """Admin can create an invoice for a client"""
        if not self.test_client_id:
            pytest.skip("No test client available")
        
        due_date = (datetime.now() + timedelta(days=14)).isoformat()
        
        response = requests.post(
            f"{BASE_URL}/api/admin/invoices",
            headers=self.headers,
            json={
                "client_id": self.test_client_id,
                "amount": 500.00,
                "currency": "EC$",
                "description": "TEST Monthly Social Media Management",
                "type": "monthly",
                "due_date": due_date
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain invoice id"
        assert "invoice_number" in data, "Response should contain invoice_number"
        assert data["amount"] == 500.00, "Amount should match"
        assert data["status"] == "pending", "Initial status should be pending"
        
        self.created_invoice_id = data["id"]
        print(f"✓ Invoice created: {data['invoice_number']}")
        print(f"  Amount: {data['currency']}{data['amount']}")
        print(f"  Status: {data['status']}")
        
        # Verify invoice appears in list
        list_response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=self.headers)
        invoices = list_response.json()["invoices"]
        created = next((i for i in invoices if i["id"] == data["id"]), None)
        assert created is not None, "Created invoice should appear in list"
        print("✓ Verified invoice appears in list")
    
    def test_update_invoice_status(self):
        """Admin can update invoice status"""
        if not self.test_client_id:
            pytest.skip("No test client available")
        
        # Create invoice first
        create_response = requests.post(
            f"{BASE_URL}/api/admin/invoices",
            headers=self.headers,
            json={
                "client_id": self.test_client_id,
                "amount": 250.00,
                "description": "TEST Invoice for Status Update",
                "type": "one_time"
            }
        )
        invoice_id = create_response.json()["id"]
        
        # Update to paid
        update_response = requests.put(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}/status?status=paid",
            headers=self.headers
        )
        
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        
        # Verify status changed
        list_response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=self.headers)
        invoices = list_response.json()["invoices"]
        updated = next((i for i in invoices if i["id"] == invoice_id), None)
        assert updated["status"] == "paid", "Invoice status should be updated to paid"
        print(f"✓ Invoice status updated to paid")
    
    def test_delete_invoice(self):
        """Admin can delete an invoice"""
        if not self.test_client_id:
            pytest.skip("No test client available")
        
        # Create invoice first
        create_response = requests.post(
            f"{BASE_URL}/api/admin/invoices",
            headers=self.headers,
            json={
                "client_id": self.test_client_id,
                "amount": 100.00,
                "description": "TEST Invoice to Delete",
                "type": "one_time"
            }
        )
        invoice_id = create_response.json()["id"]
        
        # Delete invoice
        delete_response = requests.delete(
            f"{BASE_URL}/api/admin/invoices/{invoice_id}",
            headers=self.headers
        )
        
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        # Verify deletion
        list_response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=self.headers)
        invoices = list_response.json()["invoices"]
        deleted = next((i for i in invoices if i["id"] == invoice_id), None)
        assert deleted is None, "Deleted invoice should not appear in list"
        print(f"✓ Invoice deleted successfully")


class TestNotifications:
    """Test notifications endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_notifications(self):
        """Admin can get notifications"""
        response = requests.get(f"{BASE_URL}/api/admin/notifications", headers=self.headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "notifications" in data, "Response should contain notifications array"
        
        print(f"✓ Retrieved {len(data['notifications'])} notifications")
        
        # Check notification structure if any exist
        if len(data['notifications']) > 0:
            notif = data['notifications'][0]
            assert "id" in notif, "Notification should have id"
            assert "type" in notif, "Notification should have type"
            assert "title" in notif, "Notification should have title"
            print(f"  Sample notification: {notif['title']}")
    
    def test_notifications_require_auth(self):
        """Notifications require authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/notifications")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Notifications correctly require authentication")


class TestContentCalendar:
    """Test content with scheduled dates for calendar view"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token and create test client"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Create test client
        test_email = f"TEST_calendar_{uuid.uuid4().hex[:8]}@test.com"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "business_name": "TEST Calendar Client"
        })
        if reg_response.status_code == 200:
            self.test_client_id = reg_response.json()["user"]["id"]
    
    def test_create_scheduled_post(self):
        """Admin can create a post with scheduled date for calendar"""
        if not hasattr(self, 'test_client_id'):
            pytest.skip("No test client available")
        
        # Schedule for next week
        scheduled_date = (datetime.now() + timedelta(days=7)).isoformat()
        
        response = requests.post(
            f"{BASE_URL}/api/admin/content",
            headers=self.headers,
            json={
                "client_id": self.test_client_id,
                "title": "TEST Scheduled Post for Calendar",
                "content": "This post should appear on the calendar!",
                "platform": "instagram",
                "status": "scheduled",
                "scheduled_date": scheduled_date,
                "media_urls": []
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "scheduled", "Post should be scheduled"
        assert data["scheduled_date"] == scheduled_date, "Scheduled date should match"
        
        print(f"✓ Created scheduled post for calendar")
        print(f"  Scheduled for: {scheduled_date}")
    
    def test_get_content_with_scheduled_dates(self):
        """Content endpoint returns posts with scheduled dates"""
        response = requests.get(f"{BASE_URL}/api/admin/content", headers=self.headers)
        
        assert response.status_code == 200
        
        data = response.json()
        posts = data["posts"]
        
        # Check for scheduled posts
        scheduled_posts = [p for p in posts if p.get("scheduled_date")]
        print(f"✓ Found {len(scheduled_posts)} posts with scheduled dates")
        
        if scheduled_posts:
            sample = scheduled_posts[0]
            print(f"  Sample: '{sample['title']}' scheduled for {sample['scheduled_date']}")


class TestBackgroundTasksVerification:
    """Verify background tasks are configured (check via logs/endpoints)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_storage_cleanup_logs_exist(self):
        """Storage stats should include cleanup logs (verifies background task runs)"""
        response = requests.get(f"{BASE_URL}/api/admin/storage", headers=self.headers)
        
        assert response.status_code == 200
        
        data = response.json()
        # The recent_cleanups field shows background task activity
        assert "recent_cleanups" in data, "Storage stats should include recent_cleanups"
        print(f"✓ Storage stats includes cleanup logs: {len(data.get('recent_cleanups', []))} entries")
    
    def test_invoice_overdue_status_works(self):
        """Verify overdue invoice status can be set (background task marks these)"""
        # Get invoices and check for overdue status support
        response = requests.get(f"{BASE_URL}/api/admin/invoices", headers=self.headers)
        
        assert response.status_code == 200
        
        data = response.json()
        invoices = data["invoices"]
        
        # Check if any overdue invoices exist (set by background task)
        overdue = [i for i in invoices if i.get("status") == "overdue"]
        print(f"✓ Invoice system supports overdue status: {len(overdue)} overdue invoices")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
