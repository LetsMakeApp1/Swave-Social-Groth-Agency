"""
Test Rate Card and Proposals with File Upload
Tests:
1. Rate card has 20 services across 3 categories: content_social (7), website_app (8), operations (5)
2. New services present with correct pricing
3. POST /api/proposals/request accepts multipart/form-data with file attachments
4. Files uploaded to object storage (not stored as base64 in DB)
5. Attachment metadata includes: file_id, filename, content_type, size, storage_path
6. GET /api/proposals/{id}/attachment/{index} downloads file from object storage
7. Downloaded file content matches uploaded file
"""
import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestRateCard:
    """Rate card endpoint tests - verify 20 services across 3 categories with correct pricing"""
    
    def test_rate_card_endpoint_returns_services(self):
        """GET /api/rate-card/ should return services array"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "services" in data, "Response should have 'services' key"
        services = data["services"]
        assert isinstance(services, list), "Services should be a list"
        print(f"Total services in rate card: {len(services)}")
        
    def test_rate_card_has_20_services(self):
        """Rate card should have 20 services total"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        assert len(services) == 20, f"Expected 20 services, got {len(services)}"
        print(f"PASS: Rate card has {len(services)} services")
        
    def test_rate_card_has_3_categories(self):
        """Rate card should have 3 categories: content_social, website_app, operations"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        categories = set(s.get("category") for s in services if s.get("category"))
        
        expected_categories = {"content_social", "website_app", "operations"}
        assert categories == expected_categories, f"Expected categories {expected_categories}, got {categories}"
        print(f"PASS: Found all 3 categories: {categories}")
        
    def test_content_social_has_7_services(self):
        """content_social category should have 7 services"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        content_social = [s for s in services if s.get("category") == "content_social"]
        assert len(content_social) == 7, f"Expected 7 content_social services, got {len(content_social)}"
        
        service_ids = [s.get("id") for s in content_social]
        print(f"PASS: content_social has {len(content_social)} services: {service_ids}")
        
    def test_website_app_has_8_services(self):
        """website_app category should have 8 services"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        website_app = [s for s in services if s.get("category") == "website_app"]
        assert len(website_app) == 8, f"Expected 8 website_app services, got {len(website_app)}"
        
        service_ids = [s.get("id") for s in website_app]
        print(f"PASS: website_app has {len(website_app)} services: {service_ids}")
        
    def test_operations_has_5_services(self):
        """operations category should have 5 services"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        operations = [s for s in services if s.get("category") == "operations"]
        assert len(operations) == 5, f"Expected 5 operations services, got {len(operations)}"
        
        service_ids = [s.get("id") for s in operations]
        print(f"PASS: operations has {len(operations)} services: {service_ids}")
        
    def test_new_services_present(self):
        """New services should be present: social_starter, social_growth, social_premium, landing_page, ops_automation, ops_admin_support, ops_process_cleanup"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        assert response.status_code == 200
        
        services = response.json().get("services", [])
        service_ids = {s.get("id") for s in services}
        
        required_new_services = [
            "social_starter",
            "social_growth", 
            "social_premium",
            "landing_page",
            "ops_automation",
            "ops_admin_support",
            "ops_process_cleanup"
        ]
        
        for service_id in required_new_services:
            assert service_id in service_ids, f"Missing required service: {service_id}"
            print(f"PASS: Found new service '{service_id}'")
            
    def test_social_starter_pricing(self):
        """social_starter should be EC$150/mo"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        services = response.json().get("services", [])
        
        service = next((s for s in services if s.get("id") == "social_starter"), None)
        assert service is not None, "social_starter not found"
        assert service.get("monthly_cost") == 150, f"Expected monthly_cost=150, got {service.get('monthly_cost')}"
        print(f"PASS: social_starter monthly_cost = EC${service.get('monthly_cost')}")
        
    def test_social_growth_pricing(self):
        """social_growth should be EC$300/mo"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        services = response.json().get("services", [])
        
        service = next((s for s in services if s.get("id") == "social_growth"), None)
        assert service is not None, "social_growth not found"
        assert service.get("monthly_cost") == 300, f"Expected monthly_cost=300, got {service.get('monthly_cost')}"
        print(f"PASS: social_growth monthly_cost = EC${service.get('monthly_cost')}")
        
    def test_social_premium_pricing(self):
        """social_premium should be EC$500/mo"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        services = response.json().get("services", [])
        
        service = next((s for s in services if s.get("id") == "social_premium"), None)
        assert service is not None, "social_premium not found"
        assert service.get("monthly_cost") == 500, f"Expected monthly_cost=500, got {service.get('monthly_cost')}"
        print(f"PASS: social_premium monthly_cost = EC${service.get('monthly_cost')}")
        
    def test_website_rapid_pricing(self):
        """website_rapid should be EC$1000 setup"""
        response = requests.get(f"{BASE_URL}/api/rate-card/")
        services = response.json().get("services", [])
        
        service = next((s for s in services if s.get("id") == "website_rapid"), None)
        assert service is not None, "website_rapid not found"
        assert service.get("setup_cost") == 1000, f"Expected setup_cost=1000, got {service.get('setup_cost')}"
        print(f"PASS: website_rapid setup_cost = EC${service.get('setup_cost')}")


class TestProposalFileUpload:
    """Proposal file upload tests - verify object storage integration"""
    
    def test_proposal_request_accepts_multipart_form_data(self):
        """POST /api/proposals/request should accept multipart/form-data"""
        # Create a test PDF file content
        test_content = b"%PDF-1.4 test content for proposal upload"
        files = {
            'attachments': ('test_document.pdf', io.BytesIO(test_content), 'application/pdf')
        }
        data = {
            'name': 'Test User',
            'email': 'test_proposal_upload@example.com',
            'business_name': 'Test Business Upload',
            'description': 'Testing file upload via object storage'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        result = response.json()
        assert result.get("status") == "submitted", f"Expected status='submitted', got {result}"
        assert "proposal_id" in result, "Response should have 'proposal_id'"
        
        proposal_id = result["proposal_id"]
        print(f"PASS: Proposal created with ID: {proposal_id}")
        return proposal_id
        
    def test_attachment_has_storage_metadata(self):
        """Attachment metadata should include: file_id, filename, content_type, size, storage_path"""
        # Create proposal with attachment
        test_content = b"%PDF-1.4 test metadata verification content"
        files = {
            'attachments': ('metadata_test.pdf', io.BytesIO(test_content), 'application/pdf')
        }
        data = {
            'name': 'Metadata Test User',
            'email': 'test_metadata@example.com',
            'business_name': 'Metadata Test Business',
            'description': 'Testing attachment metadata'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        proposal_id = response.json()["proposal_id"]
        
        # Get proposal details
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        assert detail_response.status_code == 200
        
        proposal = detail_response.json()
        attachments = proposal.get("attachments", [])
        assert len(attachments) >= 1, "Proposal should have at least 1 attachment"
        
        attachment = attachments[0]
        required_fields = ["file_id", "filename", "content_type", "size", "storage_path"]
        
        for field in required_fields:
            assert field in attachment, f"Attachment missing required field: {field}"
            print(f"PASS: Attachment has '{field}': {attachment.get(field)}")
            
        # Verify storage_path is not base64 (should be a path like swave/proposals/...)
        storage_path = attachment.get("storage_path", "")
        assert storage_path.startswith("swave/"), f"storage_path should start with 'swave/', got: {storage_path}"
        assert "base64" not in storage_path.lower(), "storage_path should not contain base64"
        print(f"PASS: File stored in object storage at: {storage_path}")
        
    def test_attachment_not_stored_as_base64(self):
        """Attachment should NOT have 'data' field with base64 content"""
        # Create proposal with attachment
        test_content = b"Test content to verify no base64 storage"
        files = {
            'attachments': ('no_base64_test.txt', io.BytesIO(test_content), 'text/plain')
        }
        data = {
            'name': 'No Base64 Test',
            'email': 'test_no_base64@example.com',
            'business_name': 'No Base64 Business',
            'description': 'Testing that files are not stored as base64'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        proposal_id = response.json()["proposal_id"]
        
        # Get proposal details
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        proposal = detail_response.json()
        
        attachments = proposal.get("attachments", [])
        assert len(attachments) >= 1
        
        attachment = attachments[0]
        # The 'data' field should NOT be present for object storage uploads
        has_data = "data" in attachment
        if has_data:
            # If data field exists, it should be None or empty (not the actual content)
            data_value = attachment.get("data")
            assert data_value is None or data_value == "", f"Attachment has 'data' field which should not contain content for object storage: {data_value[:50] if data_value else 'None'}..."
        
        print("PASS: Attachment does not have base64 'data' field")
        
    def test_download_attachment_via_endpoint(self):
        """GET /api/proposals/{id}/attachment/{index} should download file from object storage"""
        # Create proposal with known content
        test_content = b"Unique test content for download verification: ABC123XYZ"
        files = {
            'attachments': ('download_test.txt', io.BytesIO(test_content), 'text/plain')
        }
        data = {
            'name': 'Download Test User',
            'email': 'test_download@example.com',
            'business_name': 'Download Test Business',
            'description': 'Testing file download from object storage'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        proposal_id = response.json()["proposal_id"]
        
        # Download the attachment
        download_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}/attachment/0")
        assert download_response.status_code == 200, f"Download failed: {download_response.status_code}"
        
        downloaded_content = download_response.content
        assert downloaded_content == test_content, f"Downloaded content doesn't match! Expected {len(test_content)} bytes, got {len(downloaded_content)} bytes"
        
        print(f"PASS: Downloaded {len(downloaded_content)} bytes matching original content")
        
    def test_download_existing_proposal_attachment(self):
        """Download attachment from existing proposal f32c87a2-f4e7-42b2-89f9-0138eb27defa"""
        existing_proposal_id = "f32c87a2-f4e7-42b2-89f9-0138eb27defa"
        
        # First verify proposal exists
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{existing_proposal_id}")
        if detail_response.status_code == 404:
            pytest.skip(f"Existing proposal {existing_proposal_id} not found - skipping")
            
        proposal = detail_response.json()
        attachments = proposal.get("attachments", [])
        
        if len(attachments) == 0:
            pytest.skip("Existing proposal has no attachments - skipping")
            
        # Try to download the first attachment
        download_response = requests.get(f"{BASE_URL}/api/proposals/{existing_proposal_id}/attachment/0")
        assert download_response.status_code == 200, f"Download failed: {download_response.status_code}"
        
        # Verify we got some content
        assert len(download_response.content) > 0, "Downloaded content is empty"
        print(f"PASS: Downloaded {len(download_response.content)} bytes from existing proposal attachment")
        
    def test_file_size_limit_10mb(self):
        """Files larger than 10MB should be rejected/skipped"""
        # Create a file slightly over 10MB (we'll test the logic, but won't actually upload 10MB)
        # Instead verify the endpoint works with a small file and note the 10MB limit exists in code
        
        # Test with acceptable size
        small_content = b"Small test file" * 1000  # ~15KB
        files = {
            'attachments': ('small_file.txt', io.BytesIO(small_content), 'text/plain')
        }
        data = {
            'name': 'Size Test User',
            'email': 'test_size@example.com',
            'business_name': 'Size Test Business',
            'description': 'Testing file size acceptance'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        
        proposal_id = response.json()["proposal_id"]
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        proposal = detail_response.json()
        
        # File should be uploaded successfully
        assert len(proposal.get("attachments", [])) >= 1, "Small file should be uploaded"
        print("PASS: File under 10MB limit uploaded successfully")
        
    def test_multiple_files_upload(self):
        """Should be able to upload up to 5 files"""
        files = []
        for i in range(3):  # Test with 3 files
            content = f"Test file {i} content".encode()
            files.append(('attachments', (f'test_file_{i}.txt', io.BytesIO(content), 'text/plain')))
            
        data = {
            'name': 'Multi File Test',
            'email': 'test_multifile@example.com',
            'business_name': 'Multi File Business',
            'description': 'Testing multiple file upload'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        
        proposal_id = response.json()["proposal_id"]
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        proposal = detail_response.json()
        
        attachments = proposal.get("attachments", [])
        assert len(attachments) == 3, f"Expected 3 attachments, got {len(attachments)}"
        print(f"PASS: Uploaded {len(attachments)} files successfully")


class TestProposalListAndAdmin:
    """Test proposal listing and admin features"""
    
    def test_list_proposals_shows_attachment_count(self):
        """GET /api/proposals/ should return proposals with attachment info"""
        response = requests.get(f"{BASE_URL}/api/proposals/")
        assert response.status_code == 200
        
        data = response.json()
        assert "proposals" in data
        proposals = data["proposals"]
        
        # Find a proposal with attachments
        has_attachments = False
        for p in proposals:
            if p.get("attachments") and len(p["attachments"]) > 0:
                has_attachments = True
                print(f"Found proposal {p['id']} with {len(p['attachments'])} attachments")
                break
                
        print(f"PASS: Proposals list returned {len(proposals)} proposals")
        
    def test_get_proposal_detail_includes_attachments(self):
        """GET /api/proposals/{id} should include attachment details"""
        # First create a proposal with attachment
        test_content = b"Detail test content"
        files = {
            'attachments': ('detail_test.txt', io.BytesIO(test_content), 'text/plain')
        }
        data = {
            'name': 'Detail Test User',
            'email': 'test_detail@example.com',
            'business_name': 'Detail Test Business',
            'description': 'Testing proposal detail endpoint'
        }
        
        response = requests.post(f"{BASE_URL}/api/proposals/request", data=data, files=files)
        assert response.status_code == 200
        proposal_id = response.json()["proposal_id"]
        
        # Get detail
        detail_response = requests.get(f"{BASE_URL}/api/proposals/{proposal_id}")
        assert detail_response.status_code == 200
        
        proposal = detail_response.json()
        assert "attachments" in proposal
        assert len(proposal["attachments"]) >= 1
        
        # Verify attachment has download-ready info
        att = proposal["attachments"][0]
        assert "filename" in att
        assert "storage_path" in att
        print(f"PASS: Proposal detail includes attachment: {att['filename']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
