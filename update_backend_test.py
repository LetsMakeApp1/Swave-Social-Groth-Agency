import sys

def update_file():
    input_file = 'backend_test.py'

    with open(input_file, 'r') as f:
        lines = f.readlines()

    new_lines = []
    inserted = False

    # We want to insert before "Test user registration" comment
    target_string = '# Test user registration'

    for line in lines:
        if target_string in line and not inserted:
            # Calculate indentation from the current line
            indent = line[:line.find(target_string)]

            # Prepare the new block
            block = [
                f'{indent}# Test weak password registration\n',
                f'{indent}weak_pass_data = {{\n',
                f'{indent}    "email": f"weak_{{uuid.uuid4().hex[:8]}}@example.com",\n',
                f'{indent}    "password": "123",\n',
                f'{indent}    "business_name": "Weak Pass Business",\n',
                f'{indent}    "phone": "+1234567890"\n',
                f'{indent}}}\n',
                f'{indent}self.run_test("Weak Password Registration", "POST", "auth/register", 400, weak_pass_data)\n',
                f'\n'
            ]
            new_lines.extend(block)
            inserted = True

        new_lines.append(line)

    with open(input_file, 'w') as f:
        f.writelines(new_lines)

    if inserted:
        print("Successfully inserted weak password test case.")
    else:
        print("Could not find insertion point.")

if __name__ == '__main__':
    update_file()
