"""
Test Payment Features - SWAVE Growth OS
Tests for invoice payment, verify-payment endpoint, and payment settings
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')

class TestPaymentEndpoints:
    """Test payment-related API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin to get token
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        if login_response.status_code == 200:
            data = login_response.json()
            self.admin_token = data.get("access_token") or data.get("token")
            self.admin_headers = {"Authorization": f"Bearer {self.admin_token}"}
        else:
            self.admin_token = None
            self.admin_headers = {}
        
        # Login as client
        client_login = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "democlient"
        })
        if client_login.status_code == 200:
            data = client_login.json()
            self.client_token = data.get("access_token") or data.get("token")
            self.client_headers = {"Authorization": f"Bearer {self.client_token}"}
        else:
            self.client_token = None
            self.client_headers = {}
    
    def test_health_endpoint(self):
        """Test API health endpoint"""
        response = self.session.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print("PASS: Health endpoint working")
    
    def test_payment_settings_endpoint(self):
        """Test public payment settings endpoint"""
        response = self.session.get(f"{BASE_URL}/api/payments/settings")
        assert response.status_code == 200
        data = response.json()
        
        # Verify expected fields
        assert "default_currency" in data
        assert "ec_to_usd_rate" in data
        assert "stripe_enabled" in data
        assert "paypal_enabled" in data
        
        # Verify values
        assert data["default_currency"] == "EC$"
        assert data["ec_to_usd_rate"] == 2.7
        assert data["stripe_enabled"] == True
        print("PASS: Payment settings endpoint working")
    
    def test_pricing_tiers_endpoint(self):
        """Test pricing tiers endpoint"""
        response = self.session.get(f"{BASE_URL}/api/pricing/tiers")
        assert response.status_code == 200
        data = response.json()
        
        # Verify tiers exist
        assert "starter" in data
        assert "growth" in data
        assert "scale" in data
        print("PASS: Pricing tiers endpoint working")
    
    def test_verify_payment_endpoint_exists(self):
        """Test that verify-payment endpoint exists (requires auth)"""
        # Without auth - should return 401
        response = self.session.post(f"{BASE_URL}/api/payments/verify-payment", json={
            "invoice_id": "test-invoice-id"
        })
        # Should return 401 (unauthorized) or 400 (bad request) - not 404
        assert response.status_code in [401, 400, 422], f"Expected 401/400/422, got {response.status_code}"
        print(f"PASS: verify-payment endpoint exists (returned {response.status_code} without auth)")
    
    def test_verify_payment_with_auth(self):
        """Test verify-payment endpoint with authentication"""
        if not self.client_token:
            pytest.skip("Client authentication failed")
        
        response = self.session.post(
            f"{BASE_URL}/api/payments/verify-payment",
            json={"invoice_id": "non-existent-invoice"},
            headers=self.client_headers
        )
        # Should return 200 with status "not_found" or similar
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        print(f"PASS: verify-payment endpoint with auth returns: {data}")
    
    def test_client_invoices_endpoint(self):
        """Test client invoices endpoint"""
        if not self.client_token:
            pytest.skip("Client authentication failed")
        
        response = self.session.get(
            f"{BASE_URL}/api/client/invoices",
            headers=self.client_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "invoices" in data
        print(f"PASS: Client invoices endpoint working, found {len(data['invoices'])} invoices")
    
    def test_invoice_checkout_endpoint_exists(self):
        """Test that invoice-checkout endpoint exists"""
        if not self.client_token:
            pytest.skip("Client authentication failed")
        
        # Get client invoices first
        invoices_response = self.session.get(
            f"{BASE_URL}/api/client/invoices",
            headers=self.client_headers
        )
        invoices = invoices_response.json().get("invoices", [])
        
        # Find a pending invoice
        pending_invoice = None
        for inv in invoices:
            if inv.get("status") in ["pending", "overdue"]:
                pending_invoice = inv
                break
        
        if not pending_invoice:
            print("INFO: No pending invoices found to test checkout")
            return
        
        # Test checkout endpoint
        response = self.session.post(
            f"{BASE_URL}/api/payments/invoice-checkout",
            json={
                "invoice_id": pending_invoice["id"],
                "origin_url": "https://swave-payment-polish.preview.emergentagent.com"
            },
            headers=self.client_headers
        )
        
        # Should return 200 with checkout URL
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert "session_id" in data
        print(f"PASS: Invoice checkout endpoint working, got session_id: {data['session_id'][:20]}...")
    
    def test_admin_settings_endpoint(self):
        """Test admin settings endpoint"""
        if not self.admin_token:
            pytest.skip("Admin authentication failed")
        
        response = self.session.get(
            f"{BASE_URL}/api/admin/settings",
            headers=self.admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify notification settings exist
        assert "notifications" in data
        notifications = data["notifications"]
        
        # Check for payment reminder settings
        print(f"Notification settings: {list(notifications.keys())}")
        print("PASS: Admin settings endpoint working")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
