#!/usr/bin/env python3
"""
Simple test for invoice automation
"""

import requests
import json
import uuid
from datetime import datetime
import time

BASE_URL = "https://first-login-flow-3.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

def test_invoice_automation():
    session = requests.Session()
    
    # Login
    login_response = session.post(f"{BASE_URL}/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    
    if login_response.status_code != 200:
        print(f"❌ Login failed: {login_response.text}")
        return False
    
    token = login_response.json()["access_token"]
    session.headers.update({"Authorization": f"Bearer {token}"})
    
    # Create unique test email
    unique_id = uuid.uuid4().hex[:8]
    test_email = f"invoice_test_{unique_id}@example.com"
    
    print(f"🧪 Testing with email: {test_email}")
    
    # Step 1: Create a lead
    lead_data = {
        "contact_name": f"Invoice Test {unique_id}",
        "email": test_email,
        "business_name": f"Test Business {unique_id}",
        "source": "manual"
    }
    
    lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
    if lead_response.status_code != 200:
        print(f"❌ Failed to create lead: {lead_response.text}")
        return False
    
    lead_id = lead_response.json()["lead_id"]
    print(f"✅ Created lead: {lead_id}")
    
    # Verify lead status
    get_lead = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
    initial_status = get_lead.json().get("status")
    print(f"📊 Initial lead status: {initial_status}")
    
    # Step 2: Create a client with the same email
    client_data = {
        "email": test_email,
        "business_name": f"Test Business {unique_id}",
        "business_type": "service",
        "tier": "starter",
        "skip_onboarding": True
    }
    
    client_response = session.post(f"{BASE_URL}/admin/clients/create", json=client_data)
    if client_response.status_code != 200:
        print(f"❌ Failed to create client: {client_response.text}")
        return False
    
    client_id = client_response.json()["user_id"]
    print(f"✅ Created client: {client_id}")
    
    # Step 3: Create an invoice
    invoice_data = {
        "client_id": client_id,
        "amount": 500.00,
        "currency": "XCD",
        "description": "Test invoice for automation",
        "type": "setup"
    }
    
    invoice_response = session.post(f"{BASE_URL}/admin/invoices", json=invoice_data)
    if invoice_response.status_code != 200:
        print(f"❌ Failed to create invoice: {invoice_response.text}")
        return False
    
    invoice_id = invoice_response.json().get("invoice_id")
    print(f"✅ Created invoice: {invoice_id}")
    
    # Step 4: Check if lead was auto-moved
    time.sleep(1)  # Give it a moment
    get_lead_after = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
    if get_lead_after.status_code != 200:
        print(f"❌ Failed to get lead after invoice: {get_lead_after.text}")
        return False
    
    lead_data = get_lead_after.json()
    final_status = lead_data.get("status")
    status_history = lead_data.get("status_history", [])
    
    print(f"📊 Final lead status: {final_status}")
    print(f"📊 Status history entries: {len(status_history)}")
    
    # Check for auto_invoice in history
    auto_invoice_entry = next((h for h in status_history if h.get("mode") == "auto_invoice"), None)
    
    if final_status == "proposal_sent" and auto_invoice_entry:
        print("✅ SUCCESS: Lead auto-moved to proposal_sent by invoice creation")
        print(f"📊 Auto-invoice history entry: {auto_invoice_entry}")
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        session.delete(f"{BASE_URL}/admin/clients/{client_id}")
        
        return True
    else:
        print(f"❌ FAILED: Lead not auto-moved. Status: {final_status}, Auto-invoice entry: {auto_invoice_entry is not None}")
        
        # Show full status history for debugging
        print("📊 Full status history:")
        for i, entry in enumerate(status_history):
            print(f"  {i+1}. {entry}")
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        session.delete(f"{BASE_URL}/admin/clients/{client_id}")
        
        return False

if __name__ == "__main__":
    success = test_invoice_automation()
    print(f"\n{'🎉 TEST PASSED' if success else '❌ TEST FAILED'}")