import sys

with open('backend_test.py', 'r') as f:
    content = f.read()

content = content.replace("                except:\n", "                except Exception:\n")

with open('backend_test.py', 'w') as f:
    f.write(content)

print("Fixed bare excepts")
