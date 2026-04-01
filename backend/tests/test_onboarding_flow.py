"""
Test Client Onboarding Flow - Tests the complete onboarding journey
Tests:
1. Login redirects to onboarding when onboarding_complete is false
2. Complete all 5 onboarding steps
3. Recommended plan endpoint returns tier based on user choices
4. Complete onboarding marks user as complete
5. After completion, login should NOT redirect to onboarding
6. Skip onboarding functionality
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_CLIENT_EMAIL = "testclient@swave.com"
TEST_CLIENT_PASSWORD = "client123"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


class TestOnboardingFlow:
    """Test the complete client onboarding flow"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.token = None
        self.user = None
    
    def login_as_client(self):
        """Login as test client and return token"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        self.token = data["access_token"]
        self.user = data["user"]
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        return data
    
    def login_as_admin(self):
        """Login as admin and return token"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        self.token = data["access_token"]
        self.user = data["user"]
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        return data
    
    # ============== TEST 1: Login returns onboarding_complete status ==============
    def test_01_login_returns_onboarding_status(self):
        """Test that login response includes onboarding_complete field"""
        data = self.login_as_client()
        
        # Verify user object has onboarding fields
        assert "user" in data
        user = data["user"]
        assert "onboarding_complete" in user, "Missing onboarding_complete field"
        assert "onboarding_status" in user, "Missing onboarding_status field"
        
        # After reset, onboarding_complete should be False
        assert user["onboarding_complete"] == False, f"Expected onboarding_complete=False, got {user['onboarding_complete']}"
        print(f"✓ Login returns onboarding_complete={user['onboarding_complete']}")
    
    # ============== TEST 2: Get onboarding checklist status ==============
    def test_02_get_onboarding_checklist(self):
        """Test GET /api/onboarding/checklist returns checklist status"""
        self.login_as_client()
        
        response = self.session.get(f"{BASE_URL}/api/onboarding/checklist")
        assert response.status_code == 200, f"Failed to get checklist: {response.text}"
        
        data = response.json()
        assert "checklist" in data, "Missing checklist field"
        assert "onboarding_complete" in data, "Missing onboarding_complete field"
        
        checklist = data["checklist"]
        expected_steps = ["business_info", "brand_assets", "social_accounts", "posting_preferences", "plan_approved"]
        for step in expected_steps:
            assert step in checklist, f"Missing step: {step}"
        
        print(f"✓ Checklist status: {checklist}")
    
    # ============== TEST 3: Save Step 1 - Business Info ==============
    def test_03_save_business_info_step(self):
        """Test saving business info step"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/checklist/step", json={
            "step_id": "business_info",
            "data": {
                "business_name": "Test Client Business",
                "industry": "retail",
                "description": "A test business for onboarding",
                "website": "https://testbusiness.com",
                "phone": "+1234567890"
            },
            "completed": True
        })
        
        assert response.status_code == 200, f"Failed to save business info: {response.text}"
        data = response.json()
        assert data["status"] == "saved"
        assert data["step_id"] == "business_info"
        print("✓ Business info step saved")
    
    # ============== TEST 4: Save Step 2 - Brand Assets ==============
    def test_04_save_brand_assets_step(self):
        """Test saving brand assets step"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/checklist/step", json={
            "step_id": "brand_assets",
            "data": {
                "logo_url": "",
                "primary_color": "#00D4AA",
                "secondary_color": "#1A1A2E",
                "brand_voice": "professional"
            },
            "completed": True
        })
        
        assert response.status_code == 200, f"Failed to save brand assets: {response.text}"
        data = response.json()
        assert data["status"] == "saved"
        print("✓ Brand assets step saved")
    
    # ============== TEST 5: Save Step 3 - Social Accounts (3+ platforms for Scale tier) ==============
    def test_05_save_social_accounts_step(self):
        """Test saving social accounts step with 3+ platforms to trigger Scale tier"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/checklist/step", json={
            "step_id": "social_accounts",
            "data": {
                "instagram": {"handle": "@testbusiness", "connected": False},
                "facebook": {"handle": "testbusiness", "connected": False},
                "linkedin": {"handle": "testbusiness", "connected": False},
                "twitter": {"handle": "", "connected": False},
                "youtube": {"handle": "", "connected": False}
            },
            "completed": True
        })
        
        assert response.status_code == 200, f"Failed to save social accounts: {response.text}"
        data = response.json()
        assert data["status"] == "saved"
        print("✓ Social accounts step saved (3 platforms)")
    
    # ============== TEST 6: Save Step 4 - Posting Preferences (daily + reels + carousel) ==============
    def test_06_save_posting_preferences_step(self):
        """Test saving posting preferences with high-tier options"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/checklist/step", json={
            "step_id": "posting_preferences",
            "data": {
                "frequency": "daily",  # +2 points
                "preferred_times": ["morning", "evening"],
                "content_types": ["image", "carousel", "reel"],  # +1 for carousel, +1 for reel
                "topics": ["promotions", "behind-the-scenes"]
            },
            "completed": True
        })
        
        assert response.status_code == 200, f"Failed to save posting preferences: {response.text}"
        data = response.json()
        assert data["status"] == "saved"
        print("✓ Posting preferences step saved (daily + reels + carousel)")
    
    # ============== TEST 7: Get Recommended Plan (should be Scale based on choices) ==============
    def test_07_get_recommended_plan(self):
        """Test that recommended plan endpoint returns tier based on user choices"""
        self.login_as_client()
        
        response = self.session.get(f"{BASE_URL}/api/onboarding/recommended-plan")
        assert response.status_code == 200, f"Failed to get recommended plan: {response.text}"
        
        data = response.json()
        assert "recommended_tier" in data, "Missing recommended_tier"
        assert "tier_name" in data, "Missing tier_name"
        assert "monthly_cost" in data, "Missing monthly_cost"
        assert "score" in data, "Missing score"
        assert "all_tiers" in data, "Missing all_tiers"
        
        # With 3 platforms (+2), daily posting (+2), reel (+1), carousel (+1) = 6 points
        # Score >= 4 should be Scale tier
        print(f"✓ Recommended tier: {data['recommended_tier']} (score: {data['score']})")
        print(f"  Tier name: {data['tier_name']}, Monthly cost: {data['monthly_cost']}")
        
        # Verify the recommendation is based on choices (score should be >= 4 for Scale)
        assert data["score"] >= 4, f"Expected score >= 4 for Scale tier, got {data['score']}"
        assert data["recommended_tier"] == "scale", f"Expected 'scale' tier, got {data['recommended_tier']}"
    
    # ============== TEST 8: Save Step 5 - Plan Approved ==============
    def test_08_save_plan_approved_step(self):
        """Test saving plan approved step"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/checklist/step", json={
            "step_id": "plan_approved",
            "data": {
                "approved": True,
                "approved_at": "2026-01-15T10:00:00Z",
                "recommended_tier": "scale"
            },
            "completed": True
        })
        
        assert response.status_code == 200, f"Failed to save plan approved: {response.text}"
        data = response.json()
        assert data["status"] == "saved"
        print("✓ Plan approved step saved")
    
    # ============== TEST 9: Complete Onboarding ==============
    def test_09_complete_onboarding(self):
        """Test POST /api/onboarding/complete marks user as complete"""
        self.login_as_client()
        
        response = self.session.post(f"{BASE_URL}/api/onboarding/complete")
        assert response.status_code == 200, f"Failed to complete onboarding: {response.text}"
        
        data = response.json()
        assert data["status"] == "complete", f"Expected status='complete', got {data['status']}"
        assert "redirect_to" in data, "Missing redirect_to field"
        assert data["redirect_to"] == "/app/dashboard", f"Expected redirect to /app/dashboard, got {data['redirect_to']}"
        
        print(f"✓ Onboarding completed, redirect_to: {data['redirect_to']}")
    
    # ============== TEST 10: Verify user is marked as onboarding complete ==============
    def test_10_verify_onboarding_complete_after_completion(self):
        """Test that after completing onboarding, user.onboarding_complete is True"""
        data = self.login_as_client()
        
        user = data["user"]
        assert user["onboarding_complete"] == True, f"Expected onboarding_complete=True after completion, got {user['onboarding_complete']}"
        assert user["subscription_status"] == "active", f"Expected subscription_status='active', got {user['subscription_status']}"
        assert user["organization_status"] == "active", f"Expected organization_status='active', got {user['organization_status']}"
        
        print(f"✓ After completion: onboarding_complete={user['onboarding_complete']}, subscription_status={user['subscription_status']}")
    
    # ============== TEST 11: GET /auth/me returns updated onboarding status ==============
    def test_11_auth_me_returns_updated_status(self):
        """Test that GET /auth/me returns updated onboarding status"""
        self.login_as_client()
        
        response = self.session.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 200, f"Failed to get /auth/me: {response.text}"
        
        user = response.json()
        assert user["onboarding_complete"] == True, f"Expected onboarding_complete=True, got {user['onboarding_complete']}"
        
        print(f"✓ /auth/me returns onboarding_complete={user['onboarding_complete']}")
    
    # ============== TEST 12: Admin login still works ==============
    def test_12_admin_login_works(self):
        """Test that admin login still works and redirects to /admin"""
        data = self.login_as_admin()
        
        user = data["user"]
        assert user["role"] == "admin" or user["is_admin"] == True, "Admin user should have admin role"
        
        print(f"✓ Admin login works, role={user.get('role')}, is_admin={user.get('is_admin')}")


class TestOnboardingSkip:
    """Test the skip onboarding functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def test_skip_onboarding(self):
        """Test POST /api/onboarding/skip allows skipping"""
        # First reset the user
        import asyncio
        from motor.motor_asyncio import AsyncIOMotorClient
        
        async def reset_user():
            client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
            db = client[os.environ.get('DB_NAME')]
            await db.users.update_one(
                {"email": TEST_CLIENT_EMAIL},
                {"$set": {
                    "onboarding_complete": False,
                    "onboarding_skipped": False,
                    "onboarding_status": "converted",
                    "subscription_status": "pending",
                    "organization_status": "onboarding"
                }}
            )
            client.close()
        
        asyncio.run(reset_user())
        
        # Login
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        assert response.status_code == 200
        token = response.json()["access_token"]
        self.session.headers.update({"Authorization": f"Bearer {token}"})
        
        # Skip onboarding
        response = self.session.post(f"{BASE_URL}/api/onboarding/skip")
        assert response.status_code == 200, f"Failed to skip onboarding: {response.text}"
        
        data = response.json()
        assert data["status"] == "skipped"
        assert data["redirect_to"] == "/app/billing"
        
        print(f"✓ Skip onboarding works, redirect_to: {data['redirect_to']}")


class TestRecommendedPlanLogic:
    """Test the recommended plan scoring logic"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def test_starter_tier_recommendation(self):
        """Test that minimal choices result in Starter tier"""
        import asyncio
        from motor.motor_asyncio import AsyncIOMotorClient
        
        async def setup_minimal_choices():
            client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
            db = client[os.environ.get('DB_NAME')]
            
            # Reset user
            user = await db.users.find_one({"email": TEST_CLIENT_EMAIL})
            user_id = user["id"]
            
            await db.users.update_one(
                {"email": TEST_CLIENT_EMAIL},
                {"$set": {
                    "onboarding_complete": False,
                    "onboarding_skipped": False,
                    "onboarding_status": "converted"
                }}
            )
            
            # Set minimal onboarding data (1 platform, weekly posting, no reels/carousel)
            await db.onboarding_checklist_data.update_one(
                {"user_id": user_id},
                {"$set": {
                    "social_accounts": {
                        "instagram": {"handle": "@test", "connected": False}
                    },
                    "posting_preferences": {
                        "frequency": "weekly",
                        "content_types": ["image"]
                    }
                }},
                upsert=True
            )
            client.close()
        
        asyncio.run(setup_minimal_choices())
        
        # Login and get recommendation
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_CLIENT_EMAIL,
            "password": TEST_CLIENT_PASSWORD
        })
        token = response.json()["access_token"]
        self.session.headers.update({"Authorization": f"Bearer {token}"})
        
        response = self.session.get(f"{BASE_URL}/api/onboarding/recommended-plan")
        assert response.status_code == 200
        
        data = response.json()
        # 1 platform (+1), weekly posting (0), no reels/carousel (0) = 1 point
        # Score < 2 should be Starter
        print(f"✓ Minimal choices: tier={data['recommended_tier']}, score={data['score']}")
        assert data["score"] < 2, f"Expected score < 2 for Starter, got {data['score']}"
        assert data["recommended_tier"] == "starter", f"Expected 'starter' tier, got {data['recommended_tier']}"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
