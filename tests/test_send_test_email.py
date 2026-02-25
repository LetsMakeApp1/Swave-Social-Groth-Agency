"""
Test Send Test Email Feature - Backend API Tests
Tests the POST /api/admin/send-test-email endpoint
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

# Add delay between tests to avoid Resend rate limiting (2 req/sec)
@pytest.fixture(autouse=True)
def rate_limit_delay():
    yield
    time.sleep(1)  # Wait 1 second between tests

class TestSendTestEmail:
    """Tests for Send Test Email API endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_send_test_email_content_ready(self):
        """Test sending content_ready email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "content_ready",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        assert "delivered@resend.dev" in data["message"]
        print(f"✓ content_ready email sent, ID: {data['email_id']}")
    
    def test_send_test_email_content_approved(self):
        """Test sending content_approved email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "content_approved",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ content_approved email sent, ID: {data['email_id']}")
    
    def test_send_test_email_invoice_created(self):
        """Test sending invoice_created email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "invoice_created",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ invoice_created email sent, ID: {data['email_id']}")
    
    def test_send_test_email_payment_reminder(self):
        """Test sending payment_reminder email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "payment_reminder",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ payment_reminder email sent, ID: {data['email_id']}")
    
    def test_send_test_email_payment_due_today(self):
        """Test sending payment_due_today email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "payment_due_today",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ payment_due_today email sent, ID: {data['email_id']}")
    
    def test_send_test_email_payment_overdue(self):
        """Test sending payment_overdue email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "payment_overdue",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ payment_overdue email sent, ID: {data['email_id']}")
    
    def test_send_test_email_payment_received(self):
        """Test sending payment_received email type"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "payment_received",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["status"] == "sent"
        assert "email_id" in data
        print(f"✓ payment_received email sent, ID: {data['email_id']}")
    
    def test_send_test_email_invalid_email(self):
        """Test sending to invalid email format"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            headers=self.headers,
            json={
                "email_type": "content_ready",
                "recipient_email": "invalid-email"
            }
        )
        
        # Should return 422 for validation error
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"
        print("✓ Invalid email rejected with 422")
    
    def test_send_test_email_requires_auth(self):
        """Test that endpoint requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/admin/send-test-email",
            json={
                "email_type": "content_ready",
                "recipient_email": "delivered@resend.dev"
            }
        )
        
        # Should return 401 or 403 without auth
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Unauthenticated request rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
