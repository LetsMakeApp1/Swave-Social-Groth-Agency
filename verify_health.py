import requests
base_url = "https://funnel-check.preview.emergentagent.com/api"
print(f"Checking {base_url}/health")
try:
    response = requests.get(f"{base_url}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
