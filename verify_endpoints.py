import requests
import uuid

base_url = "https://funnel-check.preview.emergentagent.com"

# Check health
print(f"Checking {base_url}/health")
resp = requests.get(f"{base_url}/health")
print(f"Health: {resp.status_code}")

# Check register (weak pass)
email = f"test_{uuid.uuid4().hex[:8]}@example.com"
data = {
    "email": email,
    "password": "123",
    "business_name": "Test",
    "phone": "+123"
}
print(f"Checking {base_url}/auth/register")
resp = requests.post(f"{base_url}/auth/register", json=data)
print(f"Register status: {resp.status_code}")
print(f"Register response: {resp.text}")
