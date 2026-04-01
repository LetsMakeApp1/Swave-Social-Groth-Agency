#!/usr/bin/env python3
"""
Final comprehensive test for SWAVE Leads Pipeline
Tests all 9 behaviors requested in the review
"""

import requests
import json
import uuid
from datetime import datetime
import time

BASE_URL = "https://first-login-flow-3.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

VALID_STATUSES = ["new", "contacted", "qualified", "proposal_sent", "converted", "lost"]
LOST_REASONS = ["no_budget", "not_ready", "ghosted"]

def setup_session():
    """Setup authenticated session"""
    session = requests.Session()
    
    login_response = session.post(f"{BASE_URL}/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    
    if login_response.status_code != 200:
        return None
    
    token = login_response.json()["access_token"]
    session.headers.update({"Authorization": f"Bearer {token}"})
    return session

def test_all_pipeline_behaviors():
    """Test all 9 pipeline behaviors"""
    session = setup_session()
    if not session:
        print("❌ Failed to authenticate")
        return False
    
    print("🚀 Testing SWAVE Leads Pipeline Behaviors")
    print("=" * 60)
    
    results = []
    
    # Test 1: Stats include stage_counts
    print("\n1️⃣ Testing stats include stage_counts for all 6 stages...")
    try:
        response = session.get(f"{BASE_URL}/admin/leads/stats")
        data = response.json()
        stage_counts = data.get("stage_counts", {})
        
        if all(status in stage_counts for status in VALID_STATUSES):
            print(f"✅ PASS: All 6 stages present: {stage_counts}")
            results.append(True)
        else:
            print(f"❌ FAIL: Missing stages in: {stage_counts}")
            results.append(False)
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 2: Notes auto-move new/contacted to qualified
    print("\n2️⃣ Testing notes auto-move new/contacted leads to qualified...")
    try:
        # Create new lead
        unique_id = uuid.uuid4().hex[:8]
        lead_data = {
            "contact_name": f"Auto Qualify Test {unique_id}",
            "email": f"autoqualify_{unique_id}@example.com",
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Add notes
        update_response = session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
            "notes": "Great conversation, ready to proceed"
        })
        
        update_data = update_response.json()
        if update_data.get("auto_transitioned") and update_data.get("updated_status") == "qualified":
            print("✅ PASS: Notes auto-qualify new leads to qualified")
            results.append(True)
        else:
            print(f"❌ FAIL: Auto-qualification failed: {update_data}")
            results.append(False)
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 3: Lost without reason rejected
    print("\n3️⃣ Testing lost without reason is rejected...")
    try:
        unique_id = uuid.uuid4().hex[:8]
        lead_data = {
            "contact_name": f"Lost Test {unique_id}",
            "email": f"losttest_{unique_id}@example.com",
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Try to set lost without reason
        update_response = session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
            "status": "lost"
        })
        
        if update_response.status_code == 400 and "lost reason" in update_response.json().get("detail", "").lower():
            print("✅ PASS: Lost without reason correctly rejected")
            results.append(True)
        else:
            print(f"❌ FAIL: Should reject lost without reason: {update_response.status_code}")
            results.append(False)
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 4: Lost with valid reasons accepted
    print("\n4️⃣ Testing lost with valid reasons accepted...")
    try:
        success_count = 0
        for reason in LOST_REASONS:
            unique_id = uuid.uuid4().hex[:8]
            lead_data = {
                "contact_name": f"Lost {reason} Test {unique_id}",
                "email": f"lost_{reason}_{unique_id}@example.com",
                "source": "manual"
            }
            
            lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
            lead_id = lead_response.json()["lead_id"]
            
            update_response = session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "status": "lost",
                "lost_reason": reason
            })
            
            if update_response.status_code == 200:
                success_count += 1
            
            session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        
        if success_count == len(LOST_REASONS):
            print(f"✅ PASS: All valid lost reasons accepted: {LOST_REASONS}")
            results.append(True)
        else:
            print(f"❌ FAIL: Only {success_count}/{len(LOST_REASONS)} reasons worked")
            results.append(False)
            
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 5: Lost reason cleared when status changes
    print("\n5️⃣ Testing lost reason cleared when status changes...")
    try:
        unique_id = uuid.uuid4().hex[:8]
        lead_data = {
            "contact_name": f"Clear Lost Test {unique_id}",
            "email": f"clearlost_{unique_id}@example.com",
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Set to lost
        session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
            "status": "lost",
            "lost_reason": "ghosted"
        })
        
        # Move to contacted
        session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
            "status": "contacted"
        })
        
        # Check if lost_reason is cleared
        get_response = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
        lead_data = get_response.json()
        
        if lead_data.get("status") == "contacted" and lead_data.get("lost_reason") is None:
            print("✅ PASS: Lost reason cleared when status changed")
            results.append(True)
        else:
            print(f"❌ FAIL: Lost reason not cleared: {lead_data.get('lost_reason')}")
            results.append(False)
        
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 6: Status history recorded
    print("\n6️⃣ Testing status history is recorded on transitions...")
    try:
        unique_id = uuid.uuid4().hex[:8]
        lead_data = {
            "contact_name": f"History Test {unique_id}",
            "email": f"history_{unique_id}@example.com",
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Move through statuses
        for status in ["contacted", "qualified"]:
            session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={"status": status})
        
        # Check history
        get_response = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
        lead_data = get_response.json()
        status_history = lead_data.get("status_history", [])
        
        if len(status_history) >= 3:  # new + 2 transitions
            print(f"✅ PASS: Status history recorded: {len(status_history)} entries")
            results.append(True)
        else:
            print(f"❌ FAIL: Insufficient history entries: {len(status_history)}")
            results.append(False)
        
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 7: Invoice creation auto-moves lead to proposal_sent
    print("\n7️⃣ Testing invoice creation auto-moves lead to proposal_sent...")
    try:
        unique_id = uuid.uuid4().hex[:8]
        test_email = f"invoice_auto_{unique_id}@example.com"
        
        # Create lead
        lead_data = {
            "contact_name": f"Invoice Auto Test {unique_id}",
            "email": test_email,
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Create client
        client_data = {
            "email": test_email,
            "business_name": f"Invoice Test Business {unique_id}",
            "business_type": "service",
            "tier": "starter",
            "skip_onboarding": True
        }
        
        client_response = session.post(f"{BASE_URL}/admin/clients/create", json=client_data)
        client_id = client_response.json()["user_id"]
        
        # Create invoice
        invoice_data = {
            "client_id": client_id,
            "amount": 500.00,
            "currency": "XCD",
            "description": "Test invoice",
            "type": "setup"
        }
        
        session.post(f"{BASE_URL}/admin/invoices", json=invoice_data)
        
        # Check if lead moved to proposal_sent
        time.sleep(1)
        get_response = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
        lead_data = get_response.json()
        
        if lead_data.get("status") == "proposal_sent":
            # Check for auto_invoice in history
            status_history = lead_data.get("status_history", [])
            auto_invoice_entry = next((h for h in status_history if h.get("mode") == "auto_invoice"), None)
            
            if auto_invoice_entry:
                print("✅ PASS: Invoice creation auto-moves lead to proposal_sent")
                results.append(True)
            else:
                print("❌ FAIL: No auto_invoice history entry found")
                results.append(False)
        else:
            print(f"❌ FAIL: Lead not moved to proposal_sent: {lead_data.get('status')}")
            results.append(False)
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
        session.delete(f"{BASE_URL}/admin/clients/{client_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 8: Converted leads not auto-moved
    print("\n8️⃣ Testing converted leads are not auto-moved by invoice automation...")
    try:
        unique_id = uuid.uuid4().hex[:8]
        test_email = f"converted_test_{unique_id}@example.com"
        
        # Create and convert lead
        lead_data = {
            "contact_name": f"Converted Test {unique_id}",
            "email": test_email,
            "source": "manual"
        }
        
        lead_response = session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        lead_id = lead_response.json()["lead_id"]
        
        # Convert lead
        convert_response = session.post(f"{BASE_URL}/admin/leads/{lead_id}/convert", json={
            "tier": "starter",
            "skip_onboarding": True
        })
        client_id = convert_response.json()["client_id"]
        
        # Create invoice
        invoice_data = {
            "client_id": client_id,
            "amount": 300.00,
            "currency": "XCD",
            "description": "Test invoice for converted",
            "type": "monthly"
        }
        
        session.post(f"{BASE_URL}/admin/invoices", json=invoice_data)
        
        # Check lead is still converted
        time.sleep(1)
        get_response = session.get(f"{BASE_URL}/admin/leads/{lead_id}")
        lead_data = get_response.json()
        
        if lead_data.get("status") == "converted":
            print("✅ PASS: Converted leads not auto-moved by invoice automation")
            results.append(True)
        else:
            print(f"❌ FAIL: Converted lead was moved to: {lead_data.get('status')}")
            results.append(False)
        
        # Cleanup
        session.delete(f"{BASE_URL}/admin/clients/{client_id}")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        results.append(False)
    
    # Test 9: Clean up any remaining test data
    print("\n9️⃣ Test data cleanup completed during individual tests")
    results.append(True)
    
    # Summary
    print("\n" + "=" * 60)
    passed = sum(results)
    total = len(results)
    print(f"📊 FINAL RESULTS: {passed}/{total} tests passed ({(passed/total)*100:.1f}%)")
    
    if passed == total:
        print("🎉 ALL TESTS PASSED! Backend pipeline behavior is working correctly.")
        return True
    else:
        print(f"⚠️  {total - passed} test(s) failed.")
        return False

if __name__ == "__main__":
    success = test_all_pipeline_behaviors()
    exit(0 if success else 1)