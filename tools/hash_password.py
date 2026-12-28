"""Make the ADMIN_ACCOUNTS line for one person, without the password ever being stored in plain text.

  python3 tools/hash_password.py

It asks for the email, role, name and password (the password is not shown while you type),
then prints one line to paste into Replit > Secrets > ADMIN_ACCOUNTS (one line per person).
"""
import getpass, os, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from server import ROLES, hash_password  # noqa: E402

email = input("Work email: ").strip().lower()
print("Roles:", ", ".join(sorted(ROLES)))
role = input("Role: ").strip()
if role not in ROLES:
    sys.exit("Unknown role.")
name = input("Full name: ").strip()
pw = getpass.getpass("Password (12+ characters): ")
if len(pw) < 12 or pw != getpass.getpass("Repeat password: "):
    sys.exit("Passwords do not match or are shorter than 12 characters.")
print("\nAdd this line to ADMIN_ACCOUNTS:\n")
print(f"{email} | {role} | {name} | {hash_password(pw)}")
