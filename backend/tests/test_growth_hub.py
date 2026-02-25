"""
Growth Hub API Tests - Testing achievements, streaks, tips, heatmap, and value tracking
"""
import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://swave-payment-polish.preview.emergentagent.com').rstrip('/')

# Test credentials
CLIENT_EMAIL = "csserieux@gmail.com"
CLIENT_PASSWORD = "democlient"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"


class TestGrowthHubAuth:
    """Test authentication for Growth Hub endpoints"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Client login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in login response"
        return data["access_token"]
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in login response"
        return data["access_token"]
    
    def test_growth_hub_data_requires_auth(self):
        """Test that /growth-hub/data requires authentication"""
        response = requests.get(f"{BASE_URL}/api/growth-hub/data")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
    
    def test_growth_hub_achievements_requires_auth(self):
        """Test that /growth-hub/achievements requires authentication"""
        response = requests.get(f"{BASE_URL}/api/growth-hub/achievements")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
    
    def test_growth_hub_streak_requires_auth(self):
        """Test that /growth-hub/streak requires authentication"""
        response = requests.post(f"{BASE_URL}/api/growth-hub/streak", json={"activity_type": "login"})
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"


class TestGrowthHubData:
    """Test GET /api/growth-hub/data - Complete hub data endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200, f"Client login failed: {response.text}"
        return response.json()["access_token"]
    
    def test_get_growth_hub_data_success(self, client_token):
        """Test successful retrieval of growth hub data"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify all required fields are present
        assert "stats" in data, "Missing 'stats' in response"
        assert "streak" in data, "Missing 'streak' in response"
        assert "achievements" in data, "Missing 'achievements' in response"
        assert "tips" in data, "Missing 'tips' in response"
        assert "heatmap" in data, "Missing 'heatmap' in response"
        assert "value_delivered" in data, "Missing 'value_delivered' in response"
        assert "next_milestone" in data, "Missing 'next_milestone' in response"
        
        print(f"✓ Growth Hub data retrieved successfully")
        print(f"  - Stats: post_count={data['stats'].get('post_count', 0)}")
        print(f"  - Streak: current={data['streak'].get('current', 0)}, longest={data['streak'].get('longest', 0)}")
        print(f"  - Achievements: {data['achievements'].get('unlocked_count', 0)}/{data['achievements'].get('total_count', 0)}")
        print(f"  - Tips count: {len(data['tips'])}")
        print(f"  - Value delivered: EC${data['value_delivered'].get('total', 0)}")
    
    def test_stats_structure(self, client_token):
        """Test stats object structure"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200
        stats = response.json()["stats"]
        
        # Verify stats fields
        expected_fields = ["user_id", "tier", "post_count", "published_count", "approved_count", 
                          "pending_count", "total_reach", "total_engagement"]
        for field in expected_fields:
            assert field in stats, f"Missing '{field}' in stats"
        
        # Verify types
        assert isinstance(stats["post_count"], int), "post_count should be int"
        assert isinstance(stats["total_reach"], (int, float)), "total_reach should be numeric"
        print(f"✓ Stats structure validated: {len(expected_fields)} fields present")
    
    def test_streak_structure(self, client_token):
        """Test streak object structure"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200
        streak = response.json()["streak"]
        
        # Verify streak fields
        assert "current" in streak, "Missing 'current' in streak"
        assert "longest" in streak, "Missing 'longest' in streak"
        assert "last_activity" in streak, "Missing 'last_activity' in streak"
        
        # Streak should be at least 1 after login (API updates streak on call)
        assert streak["current"] >= 1, f"Expected streak >= 1 after login, got {streak['current']}"
        print(f"✓ Streak structure validated: current={streak['current']}, longest={streak['longest']}")
    
    def test_achievements_structure(self, client_token):
        """Test achievements object structure"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200
        achievements = response.json()["achievements"]
        
        # Verify achievements fields
        assert "items" in achievements, "Missing 'items' in achievements"
        assert "unlocked_count" in achievements, "Missing 'unlocked_count' in achievements"
        assert "total_count" in achievements, "Missing 'total_count' in achievements"
        assert "total_points" in achievements, "Missing 'total_points' in achievements"
        
        # Should have 12 achievements defined
        assert achievements["total_count"] == 12, f"Expected 12 achievements, got {achievements['total_count']}"
        
        # Verify each achievement item structure
        for item in achievements["items"]:
            assert "id" in item, "Missing 'id' in achievement item"
            assert "icon" in item, "Missing 'icon' in achievement item"
            assert "name" in item, "Missing 'name' in achievement item"
            assert "description" in item, "Missing 'description' in achievement item"
            assert "category" in item, "Missing 'category' in achievement item"
            assert "points" in item, "Missing 'points' in achievement item"
            assert "unlocked" in item, "Missing 'unlocked' in achievement item"
        
        print(f"✓ Achievements structure validated: {achievements['total_count']} achievements, {achievements['unlocked_count']} unlocked")
    
    def test_heatmap_structure(self, client_token):
        """Test heatmap data structure (7 days x 5 time slots)"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200
        heatmap = response.json()["heatmap"]
        
        # Should be 7x5 grid
        assert len(heatmap) == 7, f"Expected 7 days in heatmap, got {len(heatmap)}"
        for day_data in heatmap:
            assert len(day_data) == 5, f"Expected 5 time slots per day, got {len(day_data)}"
            for value in day_data:
                assert 0 <= value <= 100, f"Heatmap value should be 0-100, got {value}"
        
        print(f"✓ Heatmap structure validated: 7x5 grid with values 0-100")
    
    def test_value_delivered_structure(self, client_token):
        """Test value delivered calculation"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/data", headers=headers)
        
        assert response.status_code == 200
        value = response.json()["value_delivered"]
        
        assert "total" in value, "Missing 'total' in value_delivered"
        assert "breakdown" in value, "Missing 'breakdown' in value_delivered"
        assert "posts" in value["breakdown"], "Missing 'posts' in breakdown"
        assert "reach" in value["breakdown"], "Missing 'reach' in breakdown"
        assert "engagement" in value["breakdown"], "Missing 'engagement' in breakdown"
        
        print(f"✓ Value delivered structure validated: EC${value['total']}")


class TestGrowthHubAchievements:
    """Test GET /api/growth-hub/achievements endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_get_achievements_success(self, client_token):
        """Test successful retrieval of achievements"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/achievements", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "achievements" in data, "Missing 'achievements' in response"
        assert "unlocked" in data, "Missing 'unlocked' in response"
        assert "locked" in data, "Missing 'locked' in response"
        assert "total_points" in data, "Missing 'total_points' in response"
        assert "completion_rate" in data, "Missing 'completion_rate' in response"
        
        print(f"✓ Achievements endpoint working")
        print(f"  - Total: {len(data['achievements'])}")
        print(f"  - Unlocked: {len(data['unlocked'])}")
        print(f"  - Locked: {len(data['locked'])}")
        print(f"  - Total points: {data['total_points']}")
        print(f"  - Completion rate: {data['completion_rate']:.1f}%")
    
    def test_achievement_categories(self, client_token):
        """Test that all achievement categories are present"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/achievements", headers=headers)
        
        assert response.status_code == 200
        achievements = response.json()["achievements"]
        
        categories = set(a["category"] for a in achievements)
        expected_categories = {"content", "engagement", "loyalty", "performance"}
        
        assert categories == expected_categories, f"Expected categories {expected_categories}, got {categories}"
        print(f"✓ All achievement categories present: {categories}")


class TestGrowthHubStreak:
    """Test POST /api/growth-hub/streak endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_update_streak_login(self, client_token):
        """Test updating streak with login activity"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.post(
            f"{BASE_URL}/api/growth-hub/streak",
            headers=headers,
            json={"activity_type": "login"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "current" in data, "Missing 'current' in response"
        assert "longest" in data, "Missing 'longest' in response"
        assert "last_activity" in data, "Missing 'last_activity' in response"
        assert "streak_maintained" in data, "Missing 'streak_maintained' in response"
        
        # Streak should be at least 1
        assert data["current"] >= 1, f"Expected streak >= 1, got {data['current']}"
        assert data["streak_maintained"] == True, "Streak should be maintained"
        
        print(f"✓ Streak updated successfully: current={data['current']}, longest={data['longest']}")
    
    def test_update_streak_approval(self, client_token):
        """Test updating streak with approval activity"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.post(
            f"{BASE_URL}/api/growth-hub/streak",
            headers=headers,
            json={"activity_type": "approval"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "current" in data
        assert "streak_maintained" in data
        print(f"✓ Streak with approval activity: current={data['current']}")
    
    def test_streak_persistence(self, client_token):
        """Test that streak persists across API calls"""
        headers = {"Authorization": f"Bearer {client_token}"}
        
        # First call
        response1 = requests.post(
            f"{BASE_URL}/api/growth-hub/streak",
            headers=headers,
            json={"activity_type": "login"}
        )
        streak1 = response1.json()["current"]
        
        # Second call (same day - should not increment)
        response2 = requests.post(
            f"{BASE_URL}/api/growth-hub/streak",
            headers=headers,
            json={"activity_type": "login"}
        )
        streak2 = response2.json()["current"]
        
        # Streak should be same (same day)
        assert streak1 == streak2, f"Streak should not change on same day: {streak1} vs {streak2}"
        print(f"✓ Streak persistence verified: {streak1} (same day, no increment)")


class TestGrowthHubTips:
    """Test GET /api/growth-hub/tips endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_get_tips_success(self, client_token):
        """Test successful retrieval of growth tips"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/tips", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "tips" in data, "Missing 'tips' in response"
        assert "total" in data, "Missing 'total' in response"
        
        # Should have at least 1 tip
        assert len(data["tips"]) >= 1, "Expected at least 1 tip"
        
        # Verify tip structure
        for tip in data["tips"]:
            assert "id" in tip, "Missing 'id' in tip"
            assert "title" in tip, "Missing 'title' in tip"
            assert "description" in tip, "Missing 'description' in tip"
            assert "type" in tip, "Missing 'type' in tip"
            assert "priority" in tip, "Missing 'priority' in tip"
        
        print(f"✓ Tips endpoint working: {len(data['tips'])} tips returned")
        for tip in data["tips"]:
            print(f"  - [{tip['priority']}] {tip['title']}")
    
    def test_tips_with_limit(self, client_token):
        """Test tips endpoint with limit parameter"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/tips?limit=2", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["tips"]) <= 2, f"Expected max 2 tips, got {len(data['tips'])}"
        print(f"✓ Tips limit parameter working: {len(data['tips'])} tips with limit=2")


class TestGrowthHubHeatmap:
    """Test GET /api/growth-hub/heatmap endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_get_heatmap_success(self, client_token):
        """Test successful retrieval of engagement heatmap"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/heatmap", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "heatmap" in data, "Missing 'heatmap' in response"
        assert "days" in data, "Missing 'days' in response"
        assert "time_slots" in data, "Missing 'time_slots' in response"
        
        # Verify days
        expected_days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        assert data["days"] == expected_days, f"Expected days {expected_days}, got {data['days']}"
        
        # Verify time slots
        expected_slots = ["9AM", "12PM", "3PM", "6PM", "9PM"]
        assert data["time_slots"] == expected_slots, f"Expected slots {expected_slots}, got {data['time_slots']}"
        
        # Verify heatmap dimensions
        assert len(data["heatmap"]) == 7, f"Expected 7 days, got {len(data['heatmap'])}"
        for day_data in data["heatmap"]:
            assert len(day_data) == 5, f"Expected 5 slots per day, got {len(day_data)}"
        
        print(f"✓ Heatmap endpoint working: 7x5 grid")
        print(f"  - Days: {data['days']}")
        print(f"  - Time slots: {data['time_slots']}")


class TestGrowthHubValue:
    """Test GET /api/growth-hub/value endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_get_value_delivered_success(self, client_token):
        """Test successful retrieval of value delivered"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/value", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "total" in data, "Missing 'total' in response"
        assert "breakdown" in data, "Missing 'breakdown' in response"
        assert "currency" in data, "Missing 'currency' in response"
        
        # Verify breakdown structure
        breakdown = data["breakdown"]
        assert "posts" in breakdown, "Missing 'posts' in breakdown"
        assert "reach" in breakdown, "Missing 'reach' in breakdown"
        assert "engagement" in breakdown, "Missing 'engagement' in breakdown"
        
        # Each breakdown item should have count and value
        for key in ["posts", "reach", "engagement"]:
            assert "count" in breakdown[key], f"Missing 'count' in {key}"
            assert "value" in breakdown[key], f"Missing 'value' in {key}"
        
        assert data["currency"] == "EC$", f"Expected currency 'EC$', got {data['currency']}"
        
        print(f"✓ Value delivered endpoint working")
        print(f"  - Total: {data['currency']}{data['total']}")
        print(f"  - Posts: {breakdown['posts']['count']} = {data['currency']}{breakdown['posts']['value']}")
        print(f"  - Reach: {breakdown['reach']['count']} = {data['currency']}{breakdown['reach']['value']}")
        print(f"  - Engagement: {breakdown['engagement']['count']} = {data['currency']}{breakdown['engagement']['value']}")


class TestGrowthHubLeaderboard:
    """Test GET /api/growth-hub/leaderboard endpoint"""
    
    @pytest.fixture(scope="class")
    def client_token(self):
        """Get client authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CLIENT_EMAIL,
            "password": CLIENT_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["access_token"]
    
    def test_get_leaderboard_success(self, client_token):
        """Test successful retrieval of leaderboard"""
        headers = {"Authorization": f"Bearer {client_token}"}
        response = requests.get(f"{BASE_URL}/api/growth-hub/leaderboard", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "leaderboard" in data, "Missing 'leaderboard' in response"
        
        # Verify leaderboard entry structure (if any entries exist)
        for entry in data["leaderboard"]:
            assert "rank" in entry, "Missing 'rank' in leaderboard entry"
            assert "display_name" in entry, "Missing 'display_name' in leaderboard entry"
            assert "points" in entry, "Missing 'points' in leaderboard entry"
            assert "achievements" in entry, "Missing 'achievements' in leaderboard entry"
            assert "is_you" in entry, "Missing 'is_you' in leaderboard entry"
        
        print(f"✓ Leaderboard endpoint working: {len(data['leaderboard'])} entries")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
