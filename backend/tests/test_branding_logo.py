"""
Test branding logo upload feature:
1. POST /api/admin/branding/upload-logo - upload logo via object storage
2. GET /api/admin/branding/logo - serve uploaded logo 
3. GET /api/public/branding - returns logo_url when logo uploaded
4. File validation: rejects non-image files, enforces 2MB limit
"""
import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    resp = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert resp.status_code == 200, f"Admin login failed: {resp.text}"
    data = resp.json()
    return data.get("access_token") or data.get("token")


class TestPublicBrandingEndpoint:
    """GET /api/public/branding tests"""
    
    def test_public_branding_no_auth_required(self):
        """Public branding endpoint should work without auth"""
        resp = requests.get(f"{BASE_URL}/api/public/branding")
        assert resp.status_code == 200
        data = resp.json()
        assert "company_name" in data
        assert "logo_url" in data
        print(f"Public branding response: {data}")
    
    def test_public_branding_has_expected_fields(self):
        """Public branding should have all expected fields"""
        resp = requests.get(f"{BASE_URL}/api/public/branding")
        assert resp.status_code == 200
        data = resp.json()
        
        expected_fields = ["company_name", "tagline", "primary_color", "logo_url"]
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        print(f"Public branding has all expected fields")


class TestLogoUpload:
    """POST /api/admin/branding/upload-logo tests"""
    
    def test_upload_logo_requires_auth(self):
        """Upload logo should require authentication"""
        # Create a small PNG file (1x1 transparent pixel)
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  # IHDR chunk
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,  # 1x1 dimensions
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,  # bit depth, color type
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,  # IDAT chunk
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,  # IEND chunk
            0x42, 0x60, 0x82
        ])
        files = {"file": ("test.png", io.BytesIO(png_data), "image/png")}
        resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files)
        assert resp.status_code in [401, 403], f"Expected 401/403 without auth, got {resp.status_code}"
        print(f"Upload logo requires auth: {resp.status_code}")
    
    def test_upload_logo_rejects_non_image(self, admin_token):
        """Upload should reject non-image files"""
        files = {"file": ("test.txt", io.BytesIO(b"This is not an image"), "text/plain")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert resp.status_code == 400, f"Expected 400 for non-image, got {resp.status_code}"
        assert "Invalid file type" in resp.json().get("detail", "")
        print(f"Rejects non-image files: {resp.json()}")
    
    def test_upload_logo_rejects_too_large(self, admin_token):
        """Upload should reject files over 2MB"""
        # Create a file larger than 2MB
        large_data = b"x" * (2 * 1024 * 1024 + 1000)  # 2MB + 1KB
        files = {"file": ("large.png", io.BytesIO(large_data), "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert resp.status_code == 400, f"Expected 400 for large file, got {resp.status_code}"
        assert "too large" in resp.json().get("detail", "").lower()
        print(f"Rejects large files: {resp.json()}")
    
    def test_upload_valid_png_logo(self, admin_token):
        """Upload a valid PNG logo should succeed"""
        # Create a minimal valid PNG
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
            0x42, 0x60, 0x82
        ])
        files = {"file": ("swave_logo.png", io.BytesIO(png_data), "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert resp.status_code == 200, f"Upload failed: {resp.status_code} - {resp.text}"
        data = resp.json()
        assert "logo_url" in data
        assert data["logo_url"] == "/api/admin/branding/logo"
        assert "storage_path" in data
        print(f"Upload success: {data}")
    
    def test_upload_valid_jpeg_logo(self, admin_token):
        """Upload a valid JPEG logo should succeed"""
        # Minimal JPEG
        jpeg_data = bytes([
            0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46,
            0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
            0x00, 0x01, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
            0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
            0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0A, 0x0C,
            0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
            0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D,
            0x1A, 0x1C, 0x1C, 0x20, 0x24, 0x2E, 0x27, 0x20,
            0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
            0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27,
            0x39, 0x3D, 0x38, 0x32, 0x3C, 0x2E, 0x33, 0x34,
            0x32, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01,
            0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF, 0xC4,
            0x00, 0x1F, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01,
            0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00,
            0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04,
            0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0xFF,
            0xC4, 0x00, 0xB5, 0x10, 0x00, 0x02, 0x01, 0x03,
            0x03, 0x02, 0x04, 0x03, 0x05, 0x05, 0x04, 0x04,
            0x00, 0x00, 0x01, 0x7D, 0x01, 0x02, 0x03, 0x00,
            0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00,
            0x3F, 0x00, 0x7F, 0xFF, 0xD9
        ])
        files = {"file": ("logo.jpeg", io.BytesIO(jpeg_data), "image/jpeg")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert resp.status_code == 200, f"JPEG upload failed: {resp.status_code} - {resp.text}"
        print(f"JPEG upload success: {resp.json()}")


class TestServeLogo:
    """GET /api/admin/branding/logo tests"""
    
    def test_serve_logo_no_auth_required(self, admin_token):
        """Serve logo endpoint should work without auth (public)"""
        # First upload a logo
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
            0x42, 0x60, 0x82
        ])
        files = {"file": ("test_serve.png", io.BytesIO(png_data), "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        upload_resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert upload_resp.status_code == 200
        
        # Now serve without auth
        resp = requests.get(f"{BASE_URL}/api/admin/branding/logo")
        assert resp.status_code == 200
        assert "image" in resp.headers.get("Content-Type", "")
        print(f"Serve logo no auth: {resp.status_code}, content-type: {resp.headers.get('Content-Type')}")
    
    def test_serve_logo_returns_image(self, admin_token):
        """Serve logo should return image content"""
        # Make sure a logo is uploaded first
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
            0x42, 0x60, 0x82
        ])
        files = {"file": ("cache_test.png", io.BytesIO(png_data), "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        
        resp = requests.get(f"{BASE_URL}/api/admin/branding/logo")
        assert resp.status_code == 200
        content_type = resp.headers.get("Content-Type", "")
        assert "image" in content_type, f"Expected image content type, got: {content_type}"
        print(f"Content-Type: {content_type}, Content-Length: {len(resp.content)}")


class TestPublicBrandingWithLogo:
    """Test public branding after logo upload"""
    
    def test_public_branding_returns_logo_url_after_upload(self, admin_token):
        """After upload, public branding should return logo_url"""
        # Upload logo
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
            0x42, 0x60, 0x82
        ])
        files = {"file": ("public_test.png", io.BytesIO(png_data), "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        upload_resp = requests.post(f"{BASE_URL}/api/admin/branding/upload-logo", files=files, headers=headers)
        assert upload_resp.status_code == 200
        
        # Check public branding
        resp = requests.get(f"{BASE_URL}/api/public/branding")
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("logo_url") == "/api/admin/branding/logo", f"Expected logo_url to be /api/admin/branding/logo, got: {data.get('logo_url')}"
        print(f"Public branding with logo: {data}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
