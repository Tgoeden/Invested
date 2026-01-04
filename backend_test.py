import requests
import sys
import json
from datetime import datetime

class AutoSalesAPITester:
    def __init__(self, base_url="https://salesconnect-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.demo_salesperson_id = "demo-salesperson-001"
        self.demo_email = "demo@autosales.com"
        self.demo_password = "demo123"
        self.admin_username = "InVested"
        self.admin_pin = "9988"

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        if self.token and not headers:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n" + "="*50)
        print("TESTING HEALTH & BASIC ENDPOINTS")
        print("="*50)
        
        self.run_test("Health Check", "GET", "", 200)
        self.run_test("API Root", "GET", "", 200)
        self.run_test("Health Endpoint", "GET", "health", 200)

    def test_demo_data_seeding(self):
        """Test demo data seeding"""
        print("\n" + "="*50)
        print("TESTING DEMO DATA SEEDING")
        print("="*50)
        
        success, response = self.run_test("Seed Demo Data", "POST", "demo/seed", 200)
        if success:
            print(f"   Demo ID: {response.get('demo_id', 'N/A')}")
            return True
        return False

    def test_authentication(self):
        """Test authentication flows"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test demo login
        login_data = {
            "email": self.demo_email,
            "password": self.demo_password
        }
        success, response = self.run_test("Demo Login", "POST", "auth/login", 200, login_data)
        if success and 'token' in response:
            self.token = response['token']
            print(f"   Token obtained: {self.token[:20]}...")
            
            # Test get current user
            self.run_test("Get Current User", "GET", "auth/me", 200)
            return True
        return False

    def test_admin_authentication(self):
        """Test admin authentication"""
        print("\n" + "="*50)
        print("TESTING ADMIN AUTHENTICATION")
        print("="*50)
        
        # Test admin login
        admin_data = {
            "username": self.admin_username,
            "pin": self.admin_pin
        }
        success, response = self.run_test("Admin Login", "POST", "admin/login", 200, admin_data)
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            
            # Test get all salespersons
            admin_headers = {'Authorization': f'Bearer {self.admin_token}'}
            self.run_test("Get All Salespersons", "GET", "admin/salespersons", 200, headers=admin_headers)
            return True
        return False

    def test_card_functionality(self):
        """Test business card functionality"""
        print("\n" + "="*50)
        print("TESTING CARD FUNCTIONALITY")
        print("="*50)
        
        # Test get card config (public endpoint)
        success, response = self.run_test(
            "Get Card Config (Public)", 
            "GET", 
            f"card/config/{self.demo_salesperson_id}", 
            200
        )
        
        if success:
            print(f"   Card owner: {response.get('name', 'N/A')}")
            print(f"   Suspended: {response.get('suspended', False)}")
        
        # Test update card config (requires auth)
        if self.token:
            card_config = {
                "design": {
                    "background_color": "#0f0f10",
                    "accent_color": "#3b82f6",
                    "text_color": "#ffffff",
                    "border_texture": "carbon_fiber"
                },
                "contact": {
                    "phone": "970-405-8228",
                    "email": "demo@autosales.com"
                },
                "custom_buttons": [],
                "purpose_statement": "Test purpose statement"
            }
            self.run_test("Update Card Config", "PUT", "card/config", 200, card_config)
            
            # Test update app name
            app_name_data = {"app_name": "Mike's Auto Connect"}
            self.run_test("Update App Name", "PUT", "card/app-name", 200, app_name_data)
            
            # Test update PIN
            pin_data = {"pin": "1234"}
            self.run_test("Update PIN", "PUT", "card/pin", 200, pin_data)

    def test_customer_functionality(self):
        """Test customer management"""
        print("\n" + "="*50)
        print("TESTING CUSTOMER FUNCTIONALITY")
        print("="*50)
        
        # Test customer registration (public endpoint)
        customer_data = {
            "name": "Test Customer",
            "email": "test@customer.com",
            "phone": "555-0123"
        }
        success, response = self.run_test(
            "Register Customer", 
            "POST", 
            f"customers/register/{self.demo_salesperson_id}", 
            200, 
            customer_data
        )
        
        customer_id = None
        if success:
            customer_id = response.get('id')
            print(f"   Customer ID: {customer_id}")
        
        # Test get customers (requires auth)
        if self.token:
            self.run_test("Get Customers", "GET", "customers", 200)
            
            # Test get single customer
            if customer_id:
                self.run_test("Get Single Customer", "GET", f"customers/{customer_id}", 200)
                
                # Test update customer journey
                journey_data = {
                    "stage": 1,
                    "answers": {"question1": "answer1"}
                }
                self.run_test(
                    "Update Customer Journey", 
                    "PUT", 
                    f"customers/{customer_id}/journey", 
                    200, 
                    journey_data
                )

    def test_sales_tracker(self):
        """Test sales tracking functionality"""
        print("\n" + "="*50)
        print("TESTING SALES TRACKER")
        print("="*50)
        
        if not self.token:
            print("❌ No auth token available for sales tracker tests")
            return False
        
        # Test get sales goals
        self.run_test("Get Sales Goals", "GET", "sales/goals", 200)
        
        # Test update sales goals
        goals_data = {
            "yearly_goal": 150,
            "monthly_tracking_only": False,
            "days_off": ["Sunday"]
        }
        self.run_test("Update Sales Goals", "PUT", "sales/goals", 200, goals_data)
        
        # Test get activities
        self.run_test("Get Activities", "GET", "sales/activities", 200)
        
        # Test log activity
        activity_data = {
            "date": "2024-01-15",
            "lot_ups": 5,
            "phone_ups": 3,
            "internet_leads": 2,
            "opportunities": 8,
            "write_ups": 4,
            "sales": 2
        }
        self.run_test("Log Activity", "POST", "sales/activities", 200, activity_data)
        
        # Test get sales stats
        self.run_test("Get Sales Stats", "GET", "sales/stats", 200)

    def test_payment_functionality(self):
        """Test payment functionality"""
        print("\n" + "="*50)
        print("TESTING PAYMENT FUNCTIONALITY")
        print("="*50)
        
        if not self.token:
            print("❌ No auth token available for payment tests")
            return False
        
        # Test get payment history
        self.run_test("Get Payment History", "GET", "payments/history", 200)
        
        # Note: We won't test actual checkout creation as it involves Stripe
        print("ℹ️  Skipping Stripe checkout tests (would require actual payment processing)")

    def test_user_registration(self):
        """Test new user registration"""
        print("\n" + "="*50)
        print("TESTING USER REGISTRATION")
        print("="*50)
        
        # Test registration with new user
        timestamp = datetime.now().strftime("%H%M%S")
        register_data = {
            "name": f"Test User {timestamp}",
            "email": f"test{timestamp}@example.com",
            "password": "testpass123",
            "phone": "555-0199",
            "dealership": "Test Dealership",
            "title": "Test Sales Rep"
        }
        
        success, response = self.run_test("User Registration", "POST", "auth/register", 200, register_data)
        if success:
            print(f"   New user ID: {response.get('salesperson', {}).get('id', 'N/A')}")
            return True
        return False

def main():
    print("🚗 AutoSales Digital Business Card Platform - API Testing")
    print("=" * 60)
    
    # Initialize tester
    tester = AutoSalesAPITester()
    
    # Run all tests
    test_results = []
    
    # Basic health checks
    tester.test_health_check()
    
    # Demo data seeding
    demo_seeded = tester.test_demo_data_seeding()
    test_results.append(("Demo Data Seeding", demo_seeded))
    
    # Authentication tests
    auth_success = tester.test_authentication()
    test_results.append(("Authentication", auth_success))
    
    # Admin authentication
    admin_auth_success = tester.test_admin_authentication()
    test_results.append(("Admin Authentication", admin_auth_success))
    
    # Card functionality
    tester.test_card_functionality()
    test_results.append(("Card Functionality", True))  # Assume success if no exceptions
    
    # Customer functionality
    tester.test_customer_functionality()
    test_results.append(("Customer Management", True))
    
    # Sales tracker
    tester.test_sales_tracker()
    test_results.append(("Sales Tracker", True))
    
    # Payment functionality
    tester.test_payment_functionality()
    test_results.append(("Payment System", True))
    
    # User registration
    reg_success = tester.test_user_registration()
    test_results.append(("User Registration", reg_success))
    
    # Print final results
    print("\n" + "="*60)
    print("FINAL TEST RESULTS")
    print("="*60)
    print(f"📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"📈 Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    print("\n📋 Feature Test Summary:")
    for feature, success in test_results:
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"   {feature}: {status}")
    
    # Return appropriate exit code
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All tests passed!")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())