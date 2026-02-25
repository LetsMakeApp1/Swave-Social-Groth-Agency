"""
Test P0 Bug Fixes - Iteration 20
1. Payment verification endpoint: POST /api/payments/verify-payment
2. Post Preview Modal functionality
3. Billing Pay Now button
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "democlient"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


class TestHealthAndAuth:
    """Basic health and authentication tests"""
    
    def test_health_endpoint(self):
        """Test API health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print("✓ Health endpoint working")
    
    def test_client_login(self):
        """Test client login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == CLIENT_EMAIL
        assert data["user"]["role"] == "client"
        print(f"✓ Client login successful: {data['user']['business_name']}")
        return data["access_token"]


class TestPaymentVerification:
    """Test payment verification endpoint - P0 Bug #1"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_verify_payment_endpoint_exists(self, client_token):
        """Test that verify-payment endpoint exists and requires auth"""
        # Test without auth - should fail
        response = requests.post(f"{BASE_URL}/api/payments/verify-payment", json={
            "invoice_id": "test-invoice-123"
        })
        assert response.status_code == 401, "Endpoint should require authentication"
        print("✓ verify-payment endpoint requires authentication")
    
    def test_verify_payment_with_auth(self, client_token):
        """Test verify-payment endpoint with authentication"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        # Test with non-existent invoice
        response = requests.post(
            f"{BASE_URL}/api/payments/verify-payment",
            json={"invoice_id": "non-existent-invoice-123"},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        # Should return not_found status for non-existent invoice
        assert data.get("status") in ["not_found", "error"], f"Expected not_found or error, got {data}"
        print(f"✓ verify-payment returns proper status for non-existent invoice: {data.get('status')}")
    
    def test_verify_payment_response_structure(self, client_token):
        """Test verify-payment response structure"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/payments/verify-payment",
            json={"invoice_id": "test-invoice"},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "status" in data, "Response should contain 'status' field"
        print(f"✓ verify-payment response structure is correct: {data}")


class TestInvoiceCheckout:
    """Test invoice checkout endpoint for Pay Now button"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_invoice_checkout_endpoint_exists(self, client_token):
        """Test that invoice-checkout endpoint exists"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        # Test with non-existent invoice
        response = requests.post(
            f"{BASE_URL}/api/payments/invoice-checkout",
            json={
                "invoice_id": "non-existent-invoice",
                "origin_url": "https://swave-payment-polish.preview.emergentagent.com"
            },
            headers=headers
        )
        # Should return 404 for non-existent invoice
        assert response.status_code == 404, f"Expected 404 for non-existent invoice, got {response.status_code}"
        print("✓ invoice-checkout endpoint exists and returns 404 for non-existent invoice")


class TestClientContent:
    """Test client content endpoints for Post Preview Modal"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_client_content_endpoint(self, client_token):
        """Test client content endpoint returns posts"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        response = requests.get(f"{BASE_URL}/api/client/content", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "posts" in data, "Response should contain 'posts' field"
        print(f"✓ Client content endpoint returns {len(data.get('posts', []))} posts")
        
        # Check post structure if posts exist
        if data.get("posts"):
            post = data["posts"][0]
            expected_fields = ["id", "platform", "status"]
            for field in expected_fields:
                assert field in post, f"Post should contain '{field}' field"
            print(f"✓ Post structure is correct with fields: {list(post.keys())}")
    
    def test_client_invoices_endpoint(self, client_token):
        """Test client invoices endpoint"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        response = requests.get(f"{BASE_URL}/api/client/invoices", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "invoices" in data, "Response should contain 'invoices' field"
        print(f"✓ Client invoices endpoint returns {len(data.get('invoices', []))} invoices")
        
        # Check invoice structure if invoices exist
        if data.get("invoices"):
            invoice = data["invoices"][0]
            expected_fields = ["id", "amount", "status"]
            for field in expected_fields:
                assert field in invoice, f"Invoice should contain '{field}' field"
            print(f"✓ Invoice structure is correct: {invoice.get('id')}, status: {invoice.get('status')}")


class TestPaymentSettings:
    """Test payment settings endpoint"""
    
    def test_payment_settings_public(self):
        """Test public payment settings endpoint"""
        response = requests.get(f"{BASE_URL}/api/payments/settings")
        assert response.status_code == 200
        data = response.json()
        assert "stripe_enabled" in data
        assert "default_currency" in data
        print(f"✓ Payment settings: stripe_enabled={data.get('stripe_enabled')}, currency={data.get('default_currency')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
