"""
Test Social Listening API Endpoints - Iteration 27
Tests for:
- GET /api/social-listening/overview
- GET /api/social-listening/config/{client_id}
- PUT /api/social-listening/config/{client_id}
- GET /api/social-listening/insights/{client_id}
- POST /api/admin/trigger-social-listening
- GET /api/social-listening/strategies/{client_id}
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"
CLIENT_EMAIL = "testclient@swave.com"
CLIENT_PASSWORD = "democlient"
CLIENT_ID = "8cd555f9-60df-4236-a820-f4e84dc2a639"


class TestSocialListeningAPI:
    """Social Listening API endpoint tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.admin_token = token
        else:
            pytest.skip(f"Admin login failed: {login_response.status_code}")
    
    def test_health_endpoint(self):
        """Test health endpoint is working"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        assert response.json().get("status") == "healthy"
        print("✓ Health endpoint working")
    
    def test_admin_login(self):
        """Test admin can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        print("✓ Admin login successful")
    
    def test_client_login(self):
        """Test client can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        print("✓ Client login successful")
    
    # ============== Social Listening Overview ==============
    
    def test_social_listening_overview(self):
        """GET /api/social-listening/overview returns client list with insights count"""
        response = self.session.get(f"{BASE_URL}/api/social-listening/overview")
        assert response.status_code == 200
        
        data = response.json()
        assert "clients" in data
        assert "total_clients" in data
        assert isinstance(data["clients"], list)
        
        # If there are clients, verify structure
        if data["clients"]:
            client = data["clients"][0]
            assert "client_id" in client
            assert "client_name" in client
            assert "keywords_count" in client
            assert "hashtags_count" in client
            assert "competitors_count" in client
            assert "total_insights" in client
        
        print(f"✓ Social listening overview: {data['total_clients']} clients configured")
    
    def test_social_listening_overview_requires_admin(self):
        """Overview endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/social-listening/overview")
        assert response.status_code == 401
        print("✓ Overview endpoint requires admin auth")
    
    # ============== Social Listening Config ==============
    
    def test_get_client_listening_config(self):
        """GET /api/social-listening/config/{client_id} returns config"""
        response = self.session.get(f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "client_id" in data
        assert "keywords" in data
        assert "hashtags" in data
        assert "competitors" in data
        assert "platforms" in data
        
        # Verify expected data types
        assert isinstance(data["keywords"], list)
        assert isinstance(data["hashtags"], list)
        assert isinstance(data["competitors"], list)
        assert isinstance(data["platforms"], list)
        
        print(f"✓ Client config: {len(data['keywords'])} keywords, {len(data['hashtags'])} hashtags, {len(data['competitors'])} competitors")
    
    def test_update_client_listening_config(self):
        """PUT /api/social-listening/config/{client_id} updates config"""
        # First get current config
        get_response = self.session.get(f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}")
        current_config = get_response.json()
        
        # Update with new config
        new_config = {
            "keywords": current_config.get("keywords", []) + ["test_keyword_iteration27"],
            "hashtags": current_config.get("hashtags", []),
            "competitors": current_config.get("competitors", []),
            "platforms": current_config.get("platforms", ["instagram", "facebook"]),
            "sentiment_tracking": True,
            "mention_alerts": True,
            "trend_analysis": True
        }
        
        response = self.session.put(
            f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}",
            json=new_config
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("status") == "updated"
        assert data.get("client_id") == CLIENT_ID
        
        # Verify update persisted
        verify_response = self.session.get(f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}")
        verify_data = verify_response.json()
        assert "test_keyword_iteration27" in verify_data.get("keywords", [])
        
        # Cleanup - remove test keyword
        new_config["keywords"] = [k for k in new_config["keywords"] if k != "test_keyword_iteration27"]
        self.session.put(f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}", json=new_config)
        
        print("✓ Config update and persistence verified")
    
    def test_config_requires_admin(self):
        """Config endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/social-listening/config/{CLIENT_ID}")
        assert response.status_code == 401
        print("✓ Config endpoint requires admin auth")
    
    # ============== Social Listening Insights ==============
    
    def test_get_client_insights(self):
        """GET /api/social-listening/insights/{client_id} returns captured insights"""
        response = self.session.get(f"{BASE_URL}/api/social-listening/insights/{CLIENT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "insights" in data
        assert "summary" in data
        assert isinstance(data["insights"], list)
        
        # Verify summary structure
        summary = data["summary"]
        assert "total_mentions" in summary
        assert "total_trends" in summary
        assert "sentiment_breakdown" in summary
        
        # If there are insights, verify structure
        if data["insights"]:
            insight = data["insights"][0]
            assert "type" in insight
            assert "platform" in insight
            assert "content" in insight
            assert "captured_at" in insight
        
        print(f"✓ Client insights: {len(data['insights'])} insights, {summary['total_mentions']} mentions, {summary['total_trends']} trends")
    
    def test_insights_requires_admin(self):
        """Insights endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/social-listening/insights/{CLIENT_ID}")
        assert response.status_code == 401
        print("✓ Insights endpoint requires admin auth")
    
    # ============== Trigger Social Listening ==============
    
    def test_trigger_social_listening(self):
        """POST /api/admin/trigger-social-listening manually triggers scraper"""
        # Get insights count before trigger
        before_response = self.session.get(f"{BASE_URL}/api/social-listening/insights/{CLIENT_ID}")
        before_count = len(before_response.json().get("insights", []))
        
        # Trigger scraper
        response = self.session.post(f"{BASE_URL}/api/admin/trigger-social-listening")
        assert response.status_code == 200
        
        data = response.json()
        assert "status" in data
        # Status can be "completed" or "no_configs"
        assert data["status"] in ["completed", "no_configs"]
        
        if data["status"] == "completed":
            assert "clients_processed" in data
            assert "results" in data
            # Calculate total insights from results
            total_insights = sum(r.get("insights_generated", 0) for r in data.get("results", []))
            print(f"✓ Trigger scraper: {data['clients_processed']} clients, {total_insights} insights generated")
        else:
            print("✓ Trigger scraper: No configs found (expected if no clients configured)")
    
    def test_trigger_requires_admin(self):
        """Trigger endpoint requires admin authentication"""
        response = requests.post(f"{BASE_URL}/api/admin/trigger-social-listening")
        assert response.status_code == 401
        print("✓ Trigger endpoint requires admin auth")
    
    # ============== AI Strategies ==============
    
    def test_get_ai_strategies(self):
        """GET /api/social-listening/strategies/{client_id} returns AI strategies"""
        response = self.session.get(f"{BASE_URL}/api/social-listening/strategies/{CLIENT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "client_id" in data
        assert "strategies" in data
        assert "insights_analyzed" in data
        assert "generated_at" in data
        
        assert isinstance(data["strategies"], list)
        
        # If there are strategies, verify structure
        if data["strategies"]:
            strategy = data["strategies"][0]
            assert "type" in strategy
            assert "priority" in strategy
            assert "title" in strategy
            assert "description" in strategy
            assert "action_items" in strategy
            assert isinstance(strategy["action_items"], list)
        
        print(f"✓ AI strategies: {len(data['strategies'])} strategies, {data['insights_analyzed']} insights analyzed")
    
    def test_strategies_requires_admin(self):
        """Strategies endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/social-listening/strategies/{CLIENT_ID}")
        assert response.status_code == 401
        print("✓ Strategies endpoint requires admin auth")
    
    def test_strategies_invalid_client(self):
        """Strategies endpoint returns 404 for invalid client"""
        response = self.session.get(f"{BASE_URL}/api/social-listening/strategies/invalid-client-id")
        assert response.status_code == 404
        print("✓ Strategies returns 404 for invalid client")


class TestExistingEndpoints:
    """Verify existing endpoints still work after refactoring"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
    
    def test_admin_clients_endpoint(self):
        """GET /api/admin/clients still works"""
        response = self.session.get(f"{BASE_URL}/api/admin/clients")
        assert response.status_code == 200
        data = response.json()
        assert "clients" in data
        print(f"✓ Admin clients endpoint: {len(data['clients'])} clients")
    
    def test_admin_stats_endpoint(self):
        """GET /api/admin/stats still works"""
        response = self.session.get(f"{BASE_URL}/api/admin/stats")
        assert response.status_code == 200
        data = response.json()
        assert "totals" in data
        print("✓ Admin stats endpoint working")
    
    def test_client_content_endpoint(self):
        """GET /api/client/content still works"""
        # Login as client
        client_session = requests.Session()
        client_session.headers.update({"Content-Type": "application/json"})
        
        login_response = client_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            client_session.headers.update({"Authorization": f"Bearer {token}"})
            
            response = client_session.get(f"{BASE_URL}/api/client/content")
            assert response.status_code == 200
            data = response.json()
            assert "posts" in data
            print(f"✓ Client content endpoint: {len(data['posts'])} posts")
        else:
            pytest.skip("Client login failed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
