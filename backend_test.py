#!/usr/bin/env python3

import asyncio
import aiohttp
import json
import sys
from datetime import datetime

# Test configuration
BASE_URL = "https://swave-rate-card.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

class SWAVEPublicSiteEditorTester:
    def __init__(self):
        self.session = None
        self.admin_token = None
        self.test_results = []
        
    async def setup(self):
        """Initialize HTTP session"""
        self.session = aiohttp.ClientSession()
        
    async def cleanup(self):
        """Clean up HTTP session"""
        if self.session:
            await self.session.close()
            
    def log_result(self, test_name, success, details=""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"    {details}")
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })
        
    async def admin_login(self):
        """Test admin authentication"""
        try:
            payload = {
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            }
            
            async with self.session.post(f"{BASE_URL}/auth/login", json=payload) as response:
                if response.status == 200:
                    data = await response.json()
                    self.admin_token = data.get("access_token")
                    if self.admin_token:
                        self.log_result("Admin Login", True, f"Successfully authenticated as {ADMIN_EMAIL}")
                        return True
                    else:
                        self.log_result("Admin Login", False, "No access token in response")
                        return False
                else:
                    text = await response.text()
                    self.log_result("Admin Login", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("Admin Login", False, f"Exception: {str(e)}")
            return False
            
    def get_auth_headers(self):
        """Get authorization headers"""
        if not self.admin_token:
            return {}
        return {"Authorization": f"Bearer {self.admin_token}"}
        
    async def test_get_homepage_content(self):
        """Test GET /api/admin/public-site/homepage"""
        try:
            headers = self.get_auth_headers()
            async with self.session.get(f"{BASE_URL}/admin/public-site/homepage", headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify structure
                    required_fields = ["page", "draft", "published", "previous_published", "updated_at", "published_at"]
                    missing_fields = [field for field in required_fields if field not in data]
                    
                    if missing_fields:
                        self.log_result("GET Homepage Content", False, f"Missing fields: {missing_fields}")
                        return False
                        
                    # Verify content structure
                    draft_content = data.get("draft", {})
                    published_content = data.get("published", {})
                    
                    # Check for key sections in content
                    expected_sections = ["header", "hero", "proof", "services_overview", "footer"]
                    draft_sections = list(draft_content.keys())
                    published_sections = list(published_content.keys())
                    
                    self.log_result("GET Homepage Content", True, 
                                  f"Retrieved homepage with {len(draft_sections)} draft sections and {len(published_sections)} published sections")
                    return data
                else:
                    text = await response.text()
                    self.log_result("GET Homepage Content", False, f"HTTP {response.status}: {text}")
                    return None
                    
        except Exception as e:
            self.log_result("GET Homepage Content", False, f"Exception: {str(e)}")
            return None
            
    async def test_update_draft_content(self):
        """Test PUT /api/admin/public-site/homepage/draft"""
        try:
            headers = self.get_auth_headers()
            
            # Test content update
            test_content = {
                "hero": {
                    "headline": "Test Updated Headline - SWAVE Public Site Editor",
                    "subheadline": "This is a test update from the backend testing suite",
                    "badge_text": "Testing in progress"
                },
                "header": {
                    "primary_cta": {
                        "label": "Test CTA",
                        "destination": "/test",
                        "variant": "primary"
                    }
                }
            }
            
            payload = {"content": test_content}
            
            async with self.session.put(f"{BASE_URL}/admin/public-site/homepage/draft", 
                                      json=payload, headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify the update was applied
                    draft_content = data.get("draft", {})
                    hero_section = draft_content.get("hero", {})
                    
                    if hero_section.get("headline") == test_content["hero"]["headline"]:
                        self.log_result("PUT Draft Content", True, "Successfully updated draft content")
                        return True
                    else:
                        self.log_result("PUT Draft Content", False, "Draft content not updated correctly")
                        return False
                else:
                    text = await response.text()
                    self.log_result("PUT Draft Content", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("PUT Draft Content", False, f"Exception: {str(e)}")
            return False
            
    async def test_publish_content(self):
        """Test POST /api/admin/public-site/homepage/publish"""
        try:
            headers = self.get_auth_headers()
            
            async with self.session.post(f"{BASE_URL}/admin/public-site/homepage/publish", 
                                       headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify publish operation
                    published_content = data.get("published", {})
                    draft_content = data.get("draft", {})
                    
                    # Check if draft content was moved to published
                    published_hero = published_content.get("hero", {})
                    draft_hero = draft_content.get("hero", {})
                    
                    if (published_hero.get("headline") == draft_hero.get("headline") and
                        "Test Updated Headline" in published_hero.get("headline", "")):
                        self.log_result("POST Publish Content", True, "Successfully published draft content")
                        return True
                    else:
                        self.log_result("POST Publish Content", False, "Published content doesn't match draft")
                        return False
                else:
                    text = await response.text()
                    self.log_result("POST Publish Content", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("POST Publish Content", False, f"Exception: {str(e)}")
            return False
            
    async def test_rollback_content(self):
        """Test POST /api/admin/public-site/homepage/rollback"""
        try:
            headers = self.get_auth_headers()
            
            async with self.session.post(f"{BASE_URL}/admin/public-site/homepage/rollback", 
                                       headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify rollback operation
                    published_content = data.get("published", {})
                    previous_published = data.get("previous_published", {})
                    
                    # Check if content was rolled back
                    published_hero = published_content.get("hero", {})
                    
                    # After rollback, the test headline should be gone
                    if "Test Updated Headline" not in published_hero.get("headline", ""):
                        self.log_result("POST Rollback Content", True, "Successfully rolled back to previous version")
                        return True
                    else:
                        self.log_result("POST Rollback Content", False, "Rollback didn't restore previous content")
                        return False
                else:
                    text = await response.text()
                    self.log_result("POST Rollback Content", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("POST Rollback Content", False, f"Exception: {str(e)}")
            return False
            
    async def test_public_homepage_endpoint(self):
        """Test GET /api/public-site/homepage (public endpoint)"""
        try:
            # No auth headers needed for public endpoint
            async with self.session.get(f"{BASE_URL}/public-site/homepage") as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify public response structure
                    required_fields = ["page", "content", "updated_at"]
                    missing_fields = [field for field in required_fields if field not in data]
                    
                    if missing_fields:
                        self.log_result("GET Public Homepage", False, f"Missing fields: {missing_fields}")
                        return False
                        
                    # Verify content structure
                    content = data.get("content", {})
                    if not content:
                        self.log_result("GET Public Homepage", False, "No content in public response")
                        return False
                        
                    # Check for key sections
                    expected_sections = ["header", "hero", "proof", "services_overview", "footer"]
                    content_sections = list(content.keys())
                    found_sections = [s for s in expected_sections if s in content_sections]
                    
                    self.log_result("GET Public Homepage", True, 
                                  f"Public endpoint returned content with {len(found_sections)}/{len(expected_sections)} expected sections")
                    return True
                else:
                    text = await response.text()
                    self.log_result("GET Public Homepage", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("GET Public Homepage", False, f"Exception: {str(e)}")
            return False
            
    async def test_media_listing_endpoint(self):
        """Test GET /api/admin/public-site/media?page=homepage"""
        try:
            headers = self.get_auth_headers()
            
            async with self.session.get(f"{BASE_URL}/admin/public-site/media?page=homepage", 
                                      headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Verify response structure
                    if "items" not in data:
                        self.log_result("GET Media Listing", False, "No 'items' field in response")
                        return False
                        
                    items = data.get("items", [])
                    self.log_result("GET Media Listing", True, 
                                  f"Media listing endpoint working, found {len(items)} media items for homepage")
                    return True
                else:
                    text = await response.text()
                    self.log_result("GET Media Listing", False, f"HTTP {response.status}: {text}")
                    return False
                    
        except Exception as e:
            self.log_result("GET Media Listing", False, f"Exception: {str(e)}")
            return False
            
    async def test_objectid_serialization(self):
        """Test for ObjectId serialization issues"""
        try:
            headers = self.get_auth_headers()
            
            # Test all endpoints for JSON serialization
            endpoints = [
                f"{BASE_URL}/admin/public-site/homepage",
                f"{BASE_URL}/public-site/homepage",
                f"{BASE_URL}/admin/public-site/media?page=homepage"
            ]
            
            all_good = True
            for endpoint in endpoints:
                try:
                    async with self.session.get(endpoint, headers=headers) as response:
                        if response.status == 200:
                            # Try to parse JSON - this will fail if ObjectId serialization is broken
                            data = await response.json()
                            # Convert back to JSON string to ensure full serialization works
                            json.dumps(data)
                        elif response.status == 500:
                            text = await response.text()
                            if "ObjectId" in text or "not JSON serializable" in text:
                                all_good = False
                                self.log_result("ObjectId Serialization Check", False, 
                                              f"ObjectId serialization error in {endpoint}")
                                break
                except json.JSONDecodeError:
                    all_good = False
                    self.log_result("ObjectId Serialization Check", False, 
                                  f"JSON decode error in {endpoint}")
                    break
                except Exception as e:
                    if "ObjectId" in str(e) or "not JSON serializable" in str(e):
                        all_good = False
                        self.log_result("ObjectId Serialization Check", False, 
                                      f"Serialization error in {endpoint}: {str(e)}")
                        break
                        
            if all_good:
                self.log_result("ObjectId Serialization Check", True, 
                              "No ObjectId serialization issues detected")
                return True
            return False
            
        except Exception as e:
            self.log_result("ObjectId Serialization Check", False, f"Exception: {str(e)}")
            return False
            
    async def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting SWAVE Public Site Editor Backend Verification")
        print("=" * 60)
        
        await self.setup()
        
        try:
            # Test 1: Admin login
            if not await self.admin_login():
                print("\n❌ Cannot proceed without admin authentication")
                return False
                
            # Test 2: Get homepage content
            await self.test_get_homepage_content()
            
            # Test 3: Update draft content
            await self.test_update_draft_content()
            
            # Test 4: Publish content
            await self.test_publish_content()
            
            # Test 5: Rollback content
            await self.test_rollback_content()
            
            # Test 6: Public homepage endpoint
            await self.test_public_homepage_endpoint()
            
            # Test 7: Media listing endpoint
            await self.test_media_listing_endpoint()
            
            # Test 8: ObjectId serialization check
            await self.test_objectid_serialization()
            
            # Summary
            print("\n" + "=" * 60)
            print("📊 TEST SUMMARY")
            print("=" * 60)
            
            passed = sum(1 for result in self.test_results if result["success"])
            total = len(self.test_results)
            
            print(f"Total Tests: {total}")
            print(f"Passed: {passed}")
            print(f"Failed: {total - passed}")
            print(f"Success Rate: {(passed/total)*100:.1f}%")
            
            if passed == total:
                print("\n🎉 ALL TESTS PASSED - SWAVE Public Site Editor backend is working correctly!")
                return True
            else:
                print(f"\n⚠️  {total - passed} test(s) failed - see details above")
                return False
                
        finally:
            await self.cleanup()

async def main():
    """Main test runner"""
    tester = SWAVEPublicSiteEditorTester()
    success = await tester.run_all_tests()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    asyncio.run(main())