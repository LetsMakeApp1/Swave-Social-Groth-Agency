#!/usr/bin/env python3
"""
SWAVE Leads Pipeline Backend Testing
Tests the upgraded professional pipeline rules and behaviors
"""

import requests
import json
import uuid
from datetime import datetime
import time

# Configuration
BASE_URL = "https://meta-integration-6.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@swave.com"
ADMIN_PASSWORD = "demoadmin"

VALID_STATUSES = ["new", "contacted", "qualified", "proposal_sent", "converted", "lost"]
LOST_REASONS = ["no_budget", "not_ready", "ghosted"]

class SWAVEPipelineTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.test_results = []
        self.created_leads = []
        self.created_clients = []
        self.created_invoices = []
        
    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        if response_data:
            result["response_data"] = response_data
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def setup_admin_auth(self):
        """Setup admin authentication"""
        try:
            response = self.session.post(
                f"{BASE_URL}/auth/login",
                json={
                    "email": ADMIN_EMAIL,
                    "password": ADMIN_PASSWORD
                },
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and data.get("user", {}).get("is_admin"):
                    self.admin_token = data["access_token"]
                    self.session.headers.update({"Authorization": f"Bearer {self.admin_token}"})
                    return True
            return False
        except Exception:
            return False
    
    def create_test_lead(self, email_suffix="", status="new"):
        """Helper to create a test lead"""
        unique_id = uuid.uuid4().hex[:8]
        test_email = f"pipeline_test_{unique_id}{email_suffix}@example.com"
        
        lead_data = {
            "contact_name": f"Pipeline Test {unique_id}",
            "email": test_email,
            "business_name": f"Test Business {unique_id}",
            "source": "manual",
            "notes": "Created for pipeline testing"
        }
        
        response = self.session.post(f"{BASE_URL}/admin/leads", json=lead_data)
        if response.status_code == 200:
            lead_id = response.json()["lead_id"]
            self.created_leads.append(lead_id)
            
            # Set to desired status if not new
            if status != "new":
                self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={"status": status})
            
            return lead_id, test_email
        return None, None
    
    def test_1_stats_include_stage_counts(self):
        """Test 1: GET /api/admin/leads/stats includes stage_counts for all 6 stages"""
        try:
            response = self.session.get(f"{BASE_URL}/admin/leads/stats")
            
            if response.status_code == 200:
                data = response.json()
                
                if "stage_counts" not in data:
                    self.log_test("Stats Stage Counts", False, "Missing stage_counts field in response")
                    return False
                
                stage_counts = data["stage_counts"]
                missing_stages = []
                
                for status in VALID_STATUSES:
                    if status not in stage_counts:
                        missing_stages.append(status)
                    elif not isinstance(stage_counts[status], int):
                        missing_stages.append(f"{status} (not int)")
                
                if missing_stages:
                    self.log_test("Stats Stage Counts", False, f"Missing or invalid stages: {missing_stages}")
                    return False
                
                self.log_test(
                    "Stats Stage Counts", 
                    True, 
                    f"All 6 pipeline stages present: {stage_counts}",
                    stage_counts
                )
                return True
            else:
                self.log_test("Stats Stage Counts", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Stats Stage Counts", False, f"Exception: {str(e)}")
            return False
    
    def test_2_notes_auto_move_to_qualified(self):
        """Test 2: PUT /api/admin/leads/{lead_id} with notes auto-moves new/contacted leads to qualified"""
        try:
            # Test with new lead
            lead_id_new, _ = self.create_test_lead(email_suffix="_new")
            if not lead_id_new:
                self.log_test("Notes Auto-Qualify", False, "Failed to create test lead")
                return False
            
            # Add notes to new lead
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id_new}", json={
                "notes": "Had a great conversation about their marketing needs"
            })
            
            if response.status_code != 200:
                self.log_test("Notes Auto-Qualify", False, f"Failed to update new lead: {response.text}")
                return False
            
            update_data = response.json()
            if not update_data.get("auto_transitioned") or update_data.get("updated_status") != "qualified":
                self.log_test("Notes Auto-Qualify", False, f"New lead not auto-qualified: {update_data}")
                return False
            
            # Test with contacted lead
            lead_id_contacted, _ = self.create_test_lead(email_suffix="_contacted", status="contacted")
            if not lead_id_contacted:
                self.log_test("Notes Auto-Qualify", False, "Failed to create contacted test lead")
                return False
            
            # Add notes to contacted lead
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id_contacted}", json={
                "notes": "Follow-up call completed, they're ready to move forward"
            })
            
            if response.status_code != 200:
                self.log_test("Notes Auto-Qualify", False, f"Failed to update contacted lead: {response.text}")
                return False
            
            update_data = response.json()
            if not update_data.get("auto_transitioned") or update_data.get("updated_status") != "qualified":
                self.log_test("Notes Auto-Qualify", False, f"Contacted lead not auto-qualified: {update_data}")
                return False
            
            # Test that qualified lead doesn't auto-move
            lead_id_qualified, _ = self.create_test_lead(email_suffix="_qualified", status="qualified")
            if not lead_id_qualified:
                self.log_test("Notes Auto-Qualify", False, "Failed to create qualified test lead")
                return False
            
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id_qualified}", json={
                "notes": "Additional notes on qualified lead"
            })
            
            if response.status_code != 200:
                self.log_test("Notes Auto-Qualify", False, f"Failed to update qualified lead: {response.text}")
                return False
            
            update_data = response.json()
            if update_data.get("auto_transitioned"):
                self.log_test("Notes Auto-Qualify", False, "Qualified lead should not auto-transition")
                return False
            
            self.log_test(
                "Notes Auto-Qualify", 
                True, 
                "Notes correctly auto-move new/contacted leads to qualified, but not qualified leads"
            )
            return True
            
        except Exception as e:
            self.log_test("Notes Auto-Qualify", False, f"Exception: {str(e)}")
            return False
    
    def test_3_lost_without_reason_rejected(self):
        """Test 3: PUT /api/admin/leads/{lead_id} rejects lost without lost_reason"""
        try:
            lead_id, _ = self.create_test_lead(email_suffix="_lost_no_reason")
            if not lead_id:
                self.log_test("Lost Without Reason", False, "Failed to create test lead")
                return False
            
            # Try to set status to lost without reason
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "status": "lost"
            })
            
            if response.status_code == 400:
                error_detail = response.json().get("detail", "").lower()
                if "lost reason" in error_detail:
                    self.log_test(
                        "Lost Without Reason", 
                        True, 
                        f"Correctly rejected lost without reason: {response.json().get('detail')}"
                    )
                    return True
                else:
                    self.log_test("Lost Without Reason", False, f"Wrong error message: {error_detail}")
                    return False
            else:
                self.log_test("Lost Without Reason", False, f"Should have returned 400, got {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Lost Without Reason", False, f"Exception: {str(e)}")
            return False
    
    def test_4_lost_with_valid_reasons_accepted(self):
        """Test 4: PUT /api/admin/leads/{lead_id} accepts lost with valid reasons"""
        try:
            success_count = 0
            
            for reason in LOST_REASONS:
                lead_id, _ = self.create_test_lead(email_suffix=f"_lost_{reason}")
                if not lead_id:
                    continue
                
                response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                    "status": "lost",
                    "lost_reason": reason
                })
                
                if response.status_code == 200:
                    # Verify the lead is actually lost with the reason
                    get_response = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
                    if get_response.status_code == 200:
                        lead_data = get_response.json()
                        if lead_data.get("status") == "lost" and lead_data.get("lost_reason") == reason:
                            success_count += 1
            
            if success_count == len(LOST_REASONS):
                self.log_test(
                    "Lost With Valid Reasons", 
                    True, 
                    f"All valid lost reasons accepted: {LOST_REASONS}"
                )
                return True
            else:
                self.log_test(
                    "Lost With Valid Reasons", 
                    False, 
                    f"Only {success_count}/{len(LOST_REASONS)} reasons worked"
                )
                return False
                
        except Exception as e:
            self.log_test("Lost With Valid Reasons", False, f"Exception: {str(e)}")
            return False
    
    def test_5_lost_reason_cleared_on_status_change(self):
        """Test 5: Lost reason is cleared when a lost lead moves to another status"""
        try:
            lead_id, _ = self.create_test_lead(email_suffix="_lost_clear")
            if not lead_id:
                self.log_test("Lost Reason Cleared", False, "Failed to create test lead")
                return False
            
            # Set to lost with reason
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "status": "lost",
                "lost_reason": "ghosted"
            })
            
            if response.status_code != 200:
                self.log_test("Lost Reason Cleared", False, "Failed to set lead to lost")
                return False
            
            # Verify lost reason is set
            get_response = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
            lead_data = get_response.json()
            if lead_data.get("lost_reason") != "ghosted":
                self.log_test("Lost Reason Cleared", False, "Lost reason not set properly")
                return False
            
            # Move to contacted
            response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "status": "contacted"
            })
            
            if response.status_code != 200:
                self.log_test("Lost Reason Cleared", False, "Failed to move lead to contacted")
                return False
            
            # Verify lost reason is cleared
            get_response = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
            lead_data = get_response.json()
            
            if lead_data.get("status") == "contacted" and lead_data.get("lost_reason") is None:
                self.log_test(
                    "Lost Reason Cleared", 
                    True, 
                    "Lost reason correctly cleared when status changed from lost"
                )
                return True
            else:
                self.log_test(
                    "Lost Reason Cleared", 
                    False, 
                    f"Lost reason not cleared: status={lead_data.get('status')}, lost_reason={lead_data.get('lost_reason')}"
                )
                return False
                
        except Exception as e:
            self.log_test("Lost Reason Cleared", False, f"Exception: {str(e)}")
            return False
    
    def test_6_status_history_recorded(self):
        """Test 6: Status history is recorded on transitions"""
        try:
            lead_id, _ = self.create_test_lead(email_suffix="_history")
            if not lead_id:
                self.log_test("Status History", False, "Failed to create test lead")
                return False
            
            # Move through several statuses
            statuses = ["contacted", "qualified", "proposal_sent"]
            
            for status in statuses:
                response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                    "status": status
                })
                if response.status_code != 200:
                    self.log_test("Status History", False, f"Failed to set status to {status}")
                    return False
            
            # Get lead and check history
            get_response = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
            if get_response.status_code != 200:
                self.log_test("Status History", False, "Failed to get lead details")
                return False
            
            lead_data = get_response.json()
            status_history = lead_data.get("status_history", [])
            
            if len(status_history) < 4:  # new + 3 transitions
                self.log_test("Status History", False, f"Expected at least 4 history entries, got {len(status_history)}")
                return False
            
            # Check that history entries have required fields
            required_fields = ["from", "to", "at", "mode"]
            for entry in status_history:
                missing_fields = [field for field in required_fields if field not in entry]
                if missing_fields:
                    self.log_test("Status History", False, f"History entry missing fields: {missing_fields}")
                    return False
            
            self.log_test(
                "Status History", 
                True, 
                f"Status history properly recorded: {len(status_history)} entries"
            )
            return True
            
        except Exception as e:
            self.log_test("Status History", False, f"Exception: {str(e)}")
            return False
    
    def test_7_invoice_auto_moves_lead_to_proposal_sent(self):
        """Test 7: Creating an invoice auto-moves a related open lead to proposal_sent"""
        try:
            unique_id = uuid.uuid4().hex[:8]
            test_email = f"invoice_pipeline_{unique_id}@example.com"
            
            # Create a lead
            lead_id, _ = self.create_test_lead(email_suffix=f"_{unique_id}")
            if not lead_id:
                self.log_test("Invoice Auto-Move", False, "Failed to create test lead")
                return False
            
            # Update the lead email to match what we'll use for the client
            self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "notes": "Updated email for invoice test"
            })
            
            # Create a client with the same email
            client_data = {
                "email": test_email,
                "business_name": f"Invoice Test Business {unique_id}",
                "business_type": "service",
                "tier": "starter",
                "skip_onboarding": True
            }
            
            client_response = self.session.post(f"{BASE_URL}/admin/clients/create", json=client_data)
            if client_response.status_code != 200:
                self.log_test("Invoice Auto-Move", False, f"Failed to create client: {client_response.text}")
                return False
            
            client_id = client_response.json()["user_id"]
            self.created_clients.append(client_id)
            
            # Update the lead to use the same email as the client
            update_response = self.session.put(f"{BASE_URL}/admin/leads/{lead_id}", json={
                "notes": f"Updated for invoice test with email {test_email}"
            })
            
            # Actually update the lead's email in the database (this might require direct DB access)
            # For now, let's create a new lead with the correct email
            lead_data = {
                "contact_name": f"Invoice Pipeline Test {unique_id}",
                "email": test_email,
                "business_name": f"Test Business {unique_id}",
                "source": "manual",
                "notes": "Created for invoice pipeline testing"
            }
            
            lead_response = self.session.post(f"{BASE_URL}/admin/leads", json=lead_data)
            if lead_response.status_code != 200:
                self.log_test("Invoice Auto-Move", False, "Failed to create lead with matching email")
                return False
            
            new_lead_id = lead_response.json()["lead_id"]
            self.created_leads.append(new_lead_id)
            
            # Verify lead is in an open status (new)
            get_lead = self.session.get(f"{BASE_URL}/admin/leads/{new_lead_id}")
            if get_lead.json().get("status") not in ["new", "contacted", "qualified"]:
                # Set to qualified to make it "open"
                self.session.put(f"{BASE_URL}/admin/leads/{new_lead_id}", json={"status": "qualified"})
            
            # Create an invoice for the client
            invoice_data = {
                "client_id": client_id,
                "amount": 500.00,
                "currency": "XCD",
                "description": "Test invoice for pipeline automation",
                "type": "setup"
            }
            
            invoice_response = self.session.post(f"{BASE_URL}/admin/invoices", json=invoice_data)
            if invoice_response.status_code != 200:
                self.log_test("Invoice Auto-Move", False, f"Failed to create invoice: {invoice_response.text}")
                return False
            
            invoice_id = invoice_response.json().get("invoice_id")
            if invoice_id:
                self.created_invoices.append(invoice_id)
            
            # Check if the lead was auto-moved to proposal_sent
            time.sleep(1)  # Give it a moment for any async processing
            get_lead_after = self.session.get(f"{BASE_URL}/admin/leads/{new_lead_id}")
            if get_lead_after.status_code != 200:
                self.log_test("Invoice Auto-Move", False, "Failed to get lead after invoice creation")
                return False
            
            lead_data = get_lead_after.json()
            if lead_data.get("status") == "proposal_sent":
                # Check for auto_invoice in status history
                status_history = lead_data.get("status_history", [])
                auto_invoice_entry = next((h for h in status_history if h.get("mode") == "auto_invoice"), None)
                
                if auto_invoice_entry:
                    self.log_test(
                        "Invoice Auto-Move", 
                        True, 
                        f"Invoice creation correctly auto-moved lead to proposal_sent"
                    )
                    return True
                else:
                    self.log_test("Invoice Auto-Move", False, "Lead moved to proposal_sent but no auto_invoice history entry")
                    return False
            else:
                self.log_test(
                    "Invoice Auto-Move", 
                    False, 
                    f"Lead not moved to proposal_sent, status is: {lead_data.get('status')}"
                )
                return False
                
        except Exception as e:
            self.log_test("Invoice Auto-Move", False, f"Exception: {str(e)}")
            return False
    
    def test_8_converted_leads_not_auto_moved(self):
        """Test 8: Converted leads are not auto-moved by invoice automation"""
        try:
            unique_id = uuid.uuid4().hex[:8]
            test_email = f"converted_invoice_{unique_id}@example.com"
            
            # Create and convert a lead
            lead_data = {
                "contact_name": f"Converted Test {unique_id}",
                "email": test_email,
                "business_name": f"Converted Business {unique_id}",
                "source": "manual"
            }
            
            lead_response = self.session.post(f"{BASE_URL}/admin/leads", json=lead_data)
            if lead_response.status_code != 200:
                self.log_test("Converted Not Auto-Moved", False, "Failed to create test lead")
                return False
            
            lead_id = lead_response.json()["lead_id"]
            self.created_leads.append(lead_id)
            
            # Convert the lead
            convert_response = self.session.post(f"{BASE_URL}/admin/leads/{lead_id}/convert", json={
                "tier": "starter",
                "skip_onboarding": True
            })
            
            if convert_response.status_code != 200:
                self.log_test("Converted Not Auto-Moved", False, f"Failed to convert lead: {convert_response.text}")
                return False
            
            client_id = convert_response.json()["client_id"]
            self.created_clients.append(client_id)
            
            # Verify lead is converted
            get_lead = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
            if get_lead.json().get("status") != "converted":
                self.log_test("Converted Not Auto-Moved", False, "Lead not properly converted")
                return False
            
            # Create an invoice for the converted client
            invoice_data = {
                "client_id": client_id,
                "amount": 300.00,
                "currency": "XCD",
                "description": "Test invoice for converted client",
                "type": "monthly"
            }
            
            invoice_response = self.session.post(f"{BASE_URL}/admin/invoices", json=invoice_data)
            if invoice_response.status_code != 200:
                self.log_test("Converted Not Auto-Moved", False, f"Failed to create invoice: {invoice_response.text}")
                return False
            
            # Verify lead is still converted (not moved)
            time.sleep(1)
            get_lead_after = self.session.get(f"{BASE_URL}/admin/leads/{lead_id}")
            lead_data = get_lead_after.json()
            
            if lead_data.get("status") == "converted":
                self.log_test(
                    "Converted Not Auto-Moved", 
                    True, 
                    "Converted lead correctly not auto-moved by invoice creation"
                )
                return True
            else:
                self.log_test(
                    "Converted Not Auto-Moved", 
                    False, 
                    f"Converted lead was moved to: {lead_data.get('status')}"
                )
                return False
                
        except Exception as e:
            self.log_test("Converted Not Auto-Moved", False, f"Exception: {str(e)}")
            return False
    
    def test_9_cleanup_test_data(self):
        """Test 9: Clean up test data"""
        try:
            cleanup_success = 0
            total_items = len(self.created_leads) + len(self.created_clients) + len(self.created_invoices)
            
            # Clean up leads
            for lead_id in self.created_leads:
                try:
                    response = self.session.delete(f"{BASE_URL}/admin/leads/{lead_id}")
                    if response.status_code in [200, 404]:  # 404 means already deleted
                        cleanup_success += 1
                except:
                    pass
            
            # Clean up clients
            for client_id in self.created_clients:
                try:
                    response = self.session.delete(f"{BASE_URL}/admin/clients/{client_id}")
                    if response.status_code in [200, 404]:
                        cleanup_success += 1
                except:
                    pass
            
            # Clean up invoices (if endpoint exists)
            for invoice_id in self.created_invoices:
                try:
                    response = self.session.delete(f"{BASE_URL}/admin/invoices/{invoice_id}")
                    if response.status_code in [200, 404]:
                        cleanup_success += 1
                except:
                    pass
            
            if total_items == 0:
                self.log_test("Cleanup", True, "No test data to clean up")
                return True
            
            success_rate = (cleanup_success / total_items) * 100
            if success_rate >= 80:  # Allow some failures
                self.log_test(
                    "Cleanup", 
                    True, 
                    f"Cleaned up {cleanup_success}/{total_items} test items ({success_rate:.1f}%)"
                )
                return True
            else:
                self.log_test(
                    "Cleanup", 
                    False, 
                    f"Only cleaned up {cleanup_success}/{total_items} test items ({success_rate:.1f}%)"
                )
                return False
                
        except Exception as e:
            self.log_test("Cleanup", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all pipeline tests"""
        print("🚀 Starting SWAVE Leads Pipeline Backend Tests")
        print("=" * 70)
        
        # Setup authentication
        if not self.setup_admin_auth():
            print("❌ CRITICAL: Failed to authenticate as admin")
            return 0, 9, self.test_results
        
        print("✅ Admin authentication successful")
        print("-" * 70)
        
        # Test sequence
        tests = [
            self.test_1_stats_include_stage_counts,
            self.test_2_notes_auto_move_to_qualified,
            self.test_3_lost_without_reason_rejected,
            self.test_4_lost_with_valid_reasons_accepted,
            self.test_5_lost_reason_cleared_on_status_change,
            self.test_6_status_history_recorded,
            self.test_7_invoice_auto_moves_lead_to_proposal_sent,
            self.test_8_converted_leads_not_auto_moved,
            self.test_9_cleanup_test_data
        ]
        
        passed = 0
        total = len(tests)
        
        for i, test in enumerate(tests, 1):
            print(f"\n[{i}/{total}] Running {test.__name__.replace('test_', '').replace('_', ' ').title()}...")
            try:
                if test():
                    passed += 1
                time.sleep(0.5)  # Small delay between tests
            except Exception as e:
                print(f"❌ CRITICAL ERROR in {test.__name__}: {str(e)}")
        
        print("\n" + "=" * 70)
        print(f"📊 Pipeline Test Results: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All pipeline tests passed! Backend pipeline behavior is working correctly.")
        else:
            print(f"⚠️  {total - passed} test(s) failed. See details above.")
        
        return passed, total, self.test_results

def main():
    """Main test execution"""
    tester = SWAVEPipelineTester()
    passed, total, results = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/pipeline_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "passed": passed,
                "total": total,
                "success_rate": f"{(passed/total)*100:.1f}%"
            },
            "test_results": results,
            "timestamp": datetime.now().isoformat()
        }, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/pipeline_test_results.json")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)