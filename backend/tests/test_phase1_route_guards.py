# Test Phase 1: Route Guards & User State - SWAVE Workflow Spec
# Tests state-driven navigation based on user role, onboarding_status, subscription_status

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAuthLoginWithOnboardingFields:
    """Test that login returns all onboarding-related fields"""
    
    def test_admin_login_returns_correct_fields(self):
        """Admin login should return role=admin and is_admin=true"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@swave.com",
            "password": "demoadmin"
        })
        assert response.status_code == 200
        data = response.json()
        
        # Verify token
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        
        # Verify user fields
        user = data["user"]
        assert user["role"] == "admin"
        assert user["is_admin"] == True
        assert "onboarding_complete" in user
        assert "subscription_status" in user
        print(f"✓ Admin login: role={user['role']}, is_admin={user['is_admin']}")
    
    def test_client_login_returns_onboarding_fields(self):
        """Client login should return onboarding_complete, onboarding_checklist, subscription_status"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        assert response.status_code == 200
        data = response.json()
        
        user = data["user"]
        assert user["role"] == "client"
        assert "onboarding_complete" in user
        assert "onboarding_status" in user
        assert "onboarding_checklist" in user
        assert "subscription_status" in user
        assert "organization_status" in user
        
        # Verify checklist structure
        checklist = user.get("onboarding_checklist", {})
        expected_steps = ["business_info", "brand_assets", "social_accounts", "posting_preferences", "plan_approved"]
        for step in expected_steps:
            assert step in checklist, f"Missing step: {step}"
        
        print(f"✓ Client login: onboarding_complete={user['onboarding_complete']}, subscription_status={user['subscription_status']}")


class TestOnboardingChecklistAPI:
    """Test onboarding checklist endpoints"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        return response.json()["access_token"]
    
    def test_get_onboarding_checklist(self, client_token):
        """GET /api/onboarding/checklist should return checklist status"""
        response = requests.get(
            f"{BASE_URL}/api/onboarding/checklist",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "checklist" in data
        assert "onboarding_complete" in data
        
        # Verify checklist has all 5 steps
        checklist = data["checklist"]
        expected_steps = ["business_info", "brand_assets", "social_accounts", "posting_preferences", "plan_approved"]
        for step in expected_steps:
            assert step in checklist, f"Missing step in checklist: {step}"
        
        print(f"✓ GET /api/onboarding/checklist: {len(checklist)} steps found")
    
    def test_save_checklist_step_business_info(self, client_token):
        """POST /api/onboarding/checklist/step should save business_info step"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "business_info",
                "data": {
                    "business_name": "Test Business",
                    "industry": "tech",
                    "description": "A test business",
                    "website": "https://test.com",
                    "phone": "+1234567890"
                },
                "completed": True
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "saved"
        assert data["step_id"] == "business_info"
        assert data["completed"] == True
        print("✓ POST /api/onboarding/checklist/step (business_info): saved successfully")
    
    def test_save_checklist_step_brand_assets(self, client_token):
        """POST /api/onboarding/checklist/step should save brand_assets step"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "brand_assets",
                "data": {
                    "logo_url": "",
                    "primary_color": "#00D4AA",
                    "secondary_color": "#1A1A2E",
                    "brand_voice": "professional"
                },
                "completed": True
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "saved"
        assert data["step_id"] == "brand_assets"
        print("✓ POST /api/onboarding/checklist/step (brand_assets): saved successfully")
    
    def test_save_checklist_step_social_accounts(self, client_token):
        """POST /api/onboarding/checklist/step should save social_accounts step"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "social_accounts",
                "data": {
                    "instagram": {"handle": "@testbusiness", "connected": False},
                    "facebook": {"handle": "", "connected": False}
                },
                "completed": True
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "saved"
        assert data["step_id"] == "social_accounts"
        print("✓ POST /api/onboarding/checklist/step (social_accounts): saved successfully")
    
    def test_save_checklist_step_posting_preferences(self, client_token):
        """POST /api/onboarding/checklist/step should save posting_preferences step"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "posting_preferences",
                "data": {
                    "frequency": "3x_week",
                    "preferred_times": ["evening"],
                    "content_types": ["image", "carousel"]
                },
                "completed": True
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "saved"
        assert data["step_id"] == "posting_preferences"
        print("✓ POST /api/onboarding/checklist/step (posting_preferences): saved successfully")
    
    def test_save_checklist_step_plan_approved(self, client_token):
        """POST /api/onboarding/checklist/step should save plan_approved step"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "plan_approved",
                "data": {
                    "approved": True,
                    "approved_at": "2026-01-31T12:00:00Z"
                },
                "completed": True
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "saved"
        assert data["step_id"] == "plan_approved"
        print("✓ POST /api/onboarding/checklist/step (plan_approved): saved successfully")
    
    def test_invalid_step_id_returns_400(self, client_token):
        """POST /api/onboarding/checklist/step with invalid step_id should return 400"""
        response = requests.post(
            f"{BASE_URL}/api/onboarding/checklist/step",
            headers={"Authorization": f"Bearer {client_token}"},
            json={
                "step_id": "invalid_step",
                "data": {},
                "completed": True
            }
        )
        assert response.status_code == 400
        print("✓ Invalid step_id returns 400 as expected")


class TestAuthMeEndpoint:
    """Test /auth/me endpoint returns onboarding fields"""
    
    def test_me_returns_onboarding_fields(self):
        """GET /api/auth/me should return all onboarding fields"""
        # Login first
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        token = login_response.json()["access_token"]
        
        # Get /me
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify all onboarding fields are present
        assert "onboarding_complete" in data
        assert "onboarding_status" in data
        assert "onboarding_checklist" in data
        assert "subscription_status" in data
        assert "organization_status" in data
        assert "is_admin" in data
        
        print(f"✓ GET /api/auth/me: onboarding_complete={data['onboarding_complete']}, is_admin={data['is_admin']}")


class TestOnboardingComplete:
    """Test onboarding completion endpoint"""
    
    @pytest.fixture
    def client_token(self):
        """Get client auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testclient@swave.com",
            "password": "client123"
        })
        return response.json()["access_token"]
    
    def test_complete_onboarding_requires_all_steps(self, client_token):
        """POST /api/onboarding/complete should fail if not all steps are done"""
        # First, reset the checklist to incomplete state
        import asyncio
        from motor.motor_asyncio import AsyncIOMotorClient
        
        async def reset_checklist():
            client = AsyncIOMotorClient("mongodb://localhost:27017")
            db = client["ai-growth-os"]
            await db.users.update_one(
                {"email": "testclient@swave.com"},
                {"$set": {
                    "onboarding_checklist": {
                        "business_info": True,
                        "brand_assets": True,
                        "social_accounts": True,
                        "posting_preferences": True,
                        "plan_approved": False  # One step incomplete
                    },
                    "onboarding_complete": False
                }}
            )
        
        asyncio.run(reset_checklist())
        
        # Try to complete onboarding
        response = requests.post(
            f"{BASE_URL}/api/onboarding/complete",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        # Should fail because plan_approved is not complete
        assert response.status_code == 400
        data = response.json()
        assert "plan_approved" in data.get("detail", "")
        print("✓ POST /api/onboarding/complete: correctly rejects incomplete checklist")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
