"""
Test Suite for PDF Export and WhatsApp Integration Features
Tests new endpoints added in iteration 10:
- PDF report export (GET /api/reports/export?format=pdf)
- JSON report export (GET /api/reports/export?format=json)
- Detailed JSON export (GET /api/reports/export?format=detailed)
- Historical reports (GET /api/reports/historical)
- WhatsApp status (GET /api/whatsapp/status)
- WhatsApp templates (GET /api/whatsapp/templates)
- WhatsApp logs (GET /api/whatsapp/logs)
- WhatsApp send (POST /api/whatsapp/send)
- WhatsApp notify (POST /api/whatsapp/notify)
"""
import pytest
import requests
import os
import uuid
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Admin authentication failed")


@pytest.fixture(scope="module")
def client_user():
    """Create a test client and get token + user_id"""
    unique_email = f"TEST_pdf_wa_{uuid.uuid4().hex[:8]}@example.com"
    response = requests.post(f"{BASE_URL}/api/auth/register", json={
        "email": unique_email,
        "password": "testpass123",
        "business_name": "TEST PDF WhatsApp Business",
        "phone": "+17581234567",
        "role": "client",
        "tier": "growth"
    })
    if response.status_code == 200:
        data = response.json()
        return {
            "token": data["access_token"],
            "user_id": data["user"]["id"],
            "email": unique_email
        }
    pytest.skip("Client registration failed")


# ============== PDF EXPORT TESTS ==============
class TestPDFExport:
    """PDF Report Export - routes/client.py"""
    
    def test_export_pdf_report(self, client_user):
        """GET /api/reports/export?format=pdf - Generate PDF report"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/reports/export?format=pdf", headers=headers)
        
        assert response.status_code == 200
        assert response.headers.get("content-type") == "application/pdf"
        assert "attachment" in response.headers.get("content-disposition", "")
        assert "swave_report" in response.headers.get("content-disposition", "")
        
        # Verify PDF content starts with PDF magic bytes
        assert response.content[:4] == b'%PDF'
        assert len(response.content) > 1000  # PDF should have substantial content
        print(f"✓ PDF export successful - {len(response.content)} bytes")
    
    def test_export_pdf_with_date_range(self, client_user):
        """GET /api/reports/export?format=pdf with date range"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        start_date = (datetime.now() - timedelta(days=30)).isoformat()
        end_date = datetime.now().isoformat()
        
        response = requests.get(
            f"{BASE_URL}/api/reports/export?format=pdf&start_date={start_date}&end_date={end_date}",
            headers=headers
        )
        
        assert response.status_code == 200
        assert response.headers.get("content-type") == "application/pdf"
        assert response.content[:4] == b'%PDF'
        print("✓ PDF export with date range successful")
    
    def test_export_pdf_requires_auth(self):
        """GET /api/reports/export?format=pdf - Requires authentication"""
        response = requests.get(f"{BASE_URL}/api/reports/export?format=pdf")
        assert response.status_code == 401
        print("✓ PDF export requires authentication")


# ============== JSON EXPORT TESTS ==============
class TestJSONExport:
    """JSON Report Export - routes/client.py"""
    
    def test_export_json_report(self, client_user):
        """GET /api/reports/export?format=json - Generate JSON report"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/reports/export?format=json", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify JSON structure
        assert "report_type" in data
        assert data["report_type"] == "SWAVE Growth Report"
        assert "generated_at" in data
        assert "period" in data
        assert "business" in data
        assert "summary" in data
        
        # Verify summary fields
        assert "total_leads" in data["summary"]
        assert "total_bookings" in data["summary"]
        assert "total_content_posts" in data["summary"]
        assert "conversion_rate" in data["summary"]
        
        print(f"✓ JSON export successful - summary: {data['summary']}")
    
    def test_export_detailed_json_report(self, client_user):
        """GET /api/reports/export?format=detailed - Generate detailed JSON report"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/reports/export?format=detailed", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify detailed JSON includes raw data
        assert "report_type" in data
        assert "leads" in data  # Detailed includes leads array
        assert "bookings" in data  # Detailed includes bookings array
        assert "content" in data  # Detailed includes content array
        
        assert isinstance(data["leads"], list)
        assert isinstance(data["bookings"], list)
        assert isinstance(data["content"], list)
        
        print(f"✓ Detailed JSON export successful - leads: {len(data['leads'])}, bookings: {len(data['bookings'])}")
    
    def test_export_json_with_date_range(self, client_user):
        """GET /api/reports/export?format=json with date range"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        start_date = (datetime.now() - timedelta(days=60)).isoformat()
        end_date = datetime.now().isoformat()
        
        response = requests.get(
            f"{BASE_URL}/api/reports/export?format=json&start_date={start_date}&end_date={end_date}",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "period" in data
        print("✓ JSON export with date range successful")


# ============== HISTORICAL REPORTS TESTS ==============
class TestHistoricalReports:
    """Historical Reports - routes/client.py"""
    
    def test_get_historical_report(self, client_user):
        """GET /api/reports/historical - Get historical analytics"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/reports/historical", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "period" in data
        assert "monthly_data" in data
        assert "totals" in data
        assert "chart_data" in data
        
        # Verify period info
        assert "start" in data["period"]
        assert "end" in data["period"]
        assert "months" in data["period"]
        
        # Verify totals
        assert "leads" in data["totals"]
        assert "bookings" in data["totals"]
        assert "content_posts" in data["totals"]
        assert "average_conversion" in data["totals"]
        
        # Verify chart data
        assert "labels" in data["chart_data"]
        assert "leads" in data["chart_data"]
        assert "bookings" in data["chart_data"]
        
        print(f"✓ Historical report successful - {data['period']['months']} months of data")
    
    def test_historical_report_with_date_filter(self, client_user):
        """GET /api/reports/historical with date filtering"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        start_date = (datetime.now() - timedelta(days=180)).isoformat()
        end_date = datetime.now().isoformat()
        
        response = requests.get(
            f"{BASE_URL}/api/reports/historical?start_date={start_date}&end_date={end_date}",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "monthly_data" in data
        assert isinstance(data["monthly_data"], list)
        print(f"✓ Historical report with date filter - {len(data['monthly_data'])} months")
    
    def test_historical_report_requires_auth(self):
        """GET /api/reports/historical - Requires authentication"""
        response = requests.get(f"{BASE_URL}/api/reports/historical")
        assert response.status_code == 401
        print("✓ Historical report requires authentication")


# ============== WHATSAPP STATUS TESTS ==============
class TestWhatsAppStatus:
    """WhatsApp Integration Status - routes/whatsapp.py"""
    
    def test_whatsapp_status(self):
        """GET /api/whatsapp/status - Check WhatsApp integration status"""
        response = requests.get(f"{BASE_URL}/api/whatsapp/status")
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "configured" in data
        assert "provider" in data
        assert data["provider"] == "twilio"
        
        # Since Twilio is not configured, configured should be False
        assert isinstance(data["configured"], bool)
        
        print(f"✓ WhatsApp status - configured: {data['configured']}, provider: {data['provider']}")


# ============== WHATSAPP TEMPLATES TESTS ==============
class TestWhatsAppTemplates:
    """WhatsApp Message Templates - routes/whatsapp.py"""
    
    def test_get_templates_admin(self, admin_token):
        """GET /api/whatsapp/templates - Get available templates (admin)"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/whatsapp/templates", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "templates" in data
        assert isinstance(data["templates"], list)
        assert len(data["templates"]) >= 6  # Should have at least 6 templates
        
        # Verify template structure
        for template in data["templates"]:
            assert "name" in template
            assert "preview" in template
        
        # Verify expected templates exist
        template_names = [t["name"] for t in data["templates"]]
        expected_templates = ["welcome", "booking_confirmation", "payment_reminder", 
                            "content_approval", "system_live", "monthly_report"]
        for expected in expected_templates:
            assert expected in template_names, f"Missing template: {expected}"
        
        print(f"✓ WhatsApp templates - {len(data['templates'])} templates available")
    
    def test_get_templates_requires_admin(self, client_user):
        """GET /api/whatsapp/templates - Requires admin access"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/whatsapp/templates", headers=headers)
        
        assert response.status_code == 403
        print("✓ WhatsApp templates requires admin access")
    
    def test_get_templates_requires_auth(self):
        """GET /api/whatsapp/templates - Requires authentication"""
        response = requests.get(f"{BASE_URL}/api/whatsapp/templates")
        assert response.status_code == 401
        print("✓ WhatsApp templates requires authentication")


# ============== WHATSAPP LOGS TESTS ==============
class TestWhatsAppLogs:
    """WhatsApp Message Logs - routes/whatsapp.py"""
    
    def test_get_logs_admin(self, admin_token):
        """GET /api/whatsapp/logs - Get message logs (admin)"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/whatsapp/logs", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "logs" in data
        assert isinstance(data["logs"], list)
        
        print(f"✓ WhatsApp logs - {len(data['logs'])} log entries")
    
    def test_get_logs_with_limit(self, admin_token):
        """GET /api/whatsapp/logs?limit=10 - Get logs with limit"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/whatsapp/logs?limit=10", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "logs" in data
        assert len(data["logs"]) <= 10
        print("✓ WhatsApp logs with limit")
    
    def test_get_logs_requires_admin(self, client_user):
        """GET /api/whatsapp/logs - Requires admin access"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/whatsapp/logs", headers=headers)
        
        assert response.status_code == 403
        print("✓ WhatsApp logs requires admin access")


# ============== WHATSAPP SEND TESTS ==============
class TestWhatsAppSend:
    """WhatsApp Send Message - routes/whatsapp.py"""
    
    def test_send_message_mocked(self, admin_token):
        """POST /api/whatsapp/send - Send message (mocked when Twilio not configured)"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/send", headers=headers, json={
            "to_phone": "+17581234567",
            "message": "TEST message from SWAVE"
        })
        
        assert response.status_code == 200
        data = response.json()
        
        # Since Twilio is not configured, should return mocked response
        assert "mocked" in data or "success" in data
        if data.get("mocked"):
            assert data["success"] == False
            assert "not configured" in data.get("error", "").lower()
        
        print(f"✓ WhatsApp send - mocked: {data.get('mocked', False)}")
    
    def test_send_message_with_template(self, admin_token):
        """POST /api/whatsapp/send - Send message with template"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/send", headers=headers, json={
            "to_phone": "+17581234567",
            "message": "Fallback message",
            "template_name": "welcome",
            "template_data": {"business_name": "Test Business"}
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "mocked" in data or "success" in data
        print("✓ WhatsApp send with template")
    
    def test_send_message_requires_admin(self, client_user):
        """POST /api/whatsapp/send - Requires admin access"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/send", headers=headers, json={
            "to_phone": "+17581234567",
            "message": "TEST message"
        })
        
        assert response.status_code == 403
        print("✓ WhatsApp send requires admin access")


# ============== WHATSAPP NOTIFY TESTS ==============
class TestWhatsAppNotify:
    """WhatsApp Notify Client - routes/whatsapp.py"""
    
    def test_notify_client_mocked(self, admin_token, client_user):
        """POST /api/whatsapp/notify - Send notification to client (mocked)"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/notify", headers=headers, json={
            "client_id": client_user["user_id"],
            "notification_type": "welcome"
        })
        
        assert response.status_code == 200
        data = response.json()
        
        # Should return mocked response since Twilio not configured
        assert "mocked" in data or "success" in data
        print(f"✓ WhatsApp notify - mocked: {data.get('mocked', False)}")
    
    def test_notify_with_custom_message(self, admin_token, client_user):
        """POST /api/whatsapp/notify - Send custom notification"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/notify", headers=headers, json={
            "client_id": client_user["user_id"],
            "notification_type": "custom",
            "custom_message": "This is a custom test notification from SWAVE"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "mocked" in data or "success" in data
        print("✓ WhatsApp notify with custom message")
    
    def test_notify_invalid_client(self, admin_token):
        """POST /api/whatsapp/notify - Invalid client returns 404"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/notify", headers=headers, json={
            "client_id": "non-existent-client-id",
            "notification_type": "welcome"
        })
        
        assert response.status_code == 404
        print("✓ WhatsApp notify invalid client returns 404")
    
    def test_notify_requires_admin(self, client_user):
        """POST /api/whatsapp/notify - Requires admin access"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.post(f"{BASE_URL}/api/whatsapp/notify", headers=headers, json={
            "client_id": client_user["user_id"],
            "notification_type": "welcome"
        })
        
        assert response.status_code == 403
        print("✓ WhatsApp notify requires admin access")


# ============== REGRESSION TESTS ==============
class TestRegressionExistingEndpoints:
    """Verify existing endpoints still work after new features added"""
    
    def test_health_check(self):
        """GET /api/health - Health check still works"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        assert response.json().get("status") == "healthy"
        print("✓ Health check regression passed")
    
    def test_monthly_report(self, client_user):
        """GET /api/reports/monthly - Monthly report still works"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/reports/monthly", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "period" in data
        assert "results" in data
        assert "insights" in data
        print("✓ Monthly report regression passed")
    
    def test_dashboard_stats(self, client_user):
        """GET /api/dashboard/stats - Dashboard stats still works"""
        headers = {"Authorization": f"Bearer {client_user['token']}"}
        response = requests.get(f"{BASE_URL}/api/dashboard/stats", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "content" in data
        assert "engagement" in data
        print("✓ Dashboard stats regression passed")
    
    def test_admin_stats(self, admin_token):
        """GET /api/admin/stats - Admin stats still works"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/stats", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        # Admin stats returns client_status, recent_leads, etc.
        assert "client_status" in data or "recent_leads" in data
        print("✓ Admin stats regression passed")
    
    def test_create_lead(self):
        """POST /api/leads - Lead creation still works"""
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "email": f"TEST_regression_{uuid.uuid4().hex[:8]}@example.com",
            "business_name": "TEST Regression Business",
            "source": "test",
            "tier": "growth"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "email" in data
        print("✓ Lead creation regression passed")
    
    def test_create_booking(self):
        """POST /api/bookings - Booking creation still works"""
        response = requests.post(f"{BASE_URL}/api/bookings", json={
            "date": "2025-01-15",
            "time_slot": "10:00 AM",
            "notes": "TEST regression booking"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "date" in data
        print("✓ Booking creation regression passed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
