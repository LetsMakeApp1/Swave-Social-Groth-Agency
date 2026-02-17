import sys

with open('backend_test.py', 'r') as f:
    content = f.read()

search_str = '''        # Test duplicate registration
        if hasattr(self, 'test_email'):
            duplicate_register = {
                "email": self.test_email,
                "password": "TestPass123!",
                "business_name": "Duplicate Business"
            }
            self.run_test("Duplicate Registration", "POST", "auth/register", 400, duplicate_register)'''

replace_str = '''        # Test duplicate registration (Email)
        if hasattr(self, 'test_email'):
            duplicate_register = {
                "email": self.test_email,
                "password": "TestPass123!",
                "business_name": "Different Business"
            }
            self.run_test("Duplicate Email Registration", "POST", "auth/register", 400, duplicate_register)

        # Test duplicate registration (Business Name)
        if hasattr(self, 'test_business'):
            duplicate_business = {
                "email": f"test_{uuid.uuid4().hex[:8]}@example.com",
                "password": "TestPass123!",
                "business_name": self.test_business
            }
            self.run_test("Duplicate Business Name Registration", "POST", "auth/register", 400, duplicate_business)'''

if search_str in content:
    new_content = content.replace(search_str, replace_str)
    with open('backend_test.py', 'w') as f:
        f.write(new_content)
    print("Successfully updated backend_test.py")
else:
    print("Could not find search string in backend_test.py")
    # Print a snippet to help debug
    start_idx = content.find("def test_error_cases")
    if start_idx != -1:
        print("Found test_error_cases:")
        print(content[start_idx:start_idx+1000])
    else:
        print("Could not find test_error_cases")
