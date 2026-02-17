import requests
import uuid

base_url = "https://funnel-check.preview.emergentagent.com/api"
email = f"test_{uuid.uuid4().hex[:8]}@example.com"
password = "123"
business = "Test Weak Pass"

data = {
    "email": email,
    "password": password,
    "business_name": business,
    "phone": "+1234567890"
}

print(f"Attempting to register with password: '{password}'")
response = requests.post(f"{base_url}/auth/register", json=data)
print(f"Status Code: {response.status_code}")
print(f"Response: {response.text}")
