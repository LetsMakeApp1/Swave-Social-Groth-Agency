import requests
from config import BASE_URL, TEST_EMAIL, TEST_PASSWORD

def get_auth_token():
    """Get authentication token"""
    login_data = {
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    }

    try:
        response = requests.post(f"{BASE_URL}/auth/login", json=login_data)
        if response.status_code == 200:
            return response.json().get('access_token')
        else:
            # Try to register first
            register_data = {
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD,
                "business_name": "Test SWAVE Client",
                "phone": "+1234567890"
            }
            response = requests.post(f"{BASE_URL}/auth/register", json=register_data)
            if response.status_code == 200:
                return response.json().get('access_token')
    except Exception as e:
        print(f"Auth error: {e}")

    return None
