"""
MOIN International Trade ERP - Comprehensive Backend API Tests
Tests all API endpoints: auth, users, customers, suppliers, employees, products, warehouses,
sale/purchase invoices, expenses, vouchers, returns, reports, and settings.
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
API_URL = f"{BASE_URL}/api"

# Test credentials
ADMIN_USERNAME = "test"
ADMIN_PASSWORD = "test123"


class TestSetup:
    """Setup tests - run first to verify system is working"""
    
    def test_api_health(self):
        """Test that the API is accessible"""
        response = requests.get(f"{API_URL}/health", timeout=10)
        # If health endpoint doesn't exist, try login
        if response.status_code == 404:
            response = requests.post(f"{API_URL}/auth/login", json={
                "username": ADMIN_USERNAME,
                "password": ADMIN_PASSWORD
            }, timeout=10)
        assert response.status_code in [200, 401, 404], f"API not responding: {response.status_code}"
        print(f"✓ API is accessible at {BASE_URL}")


class TestAuthentication:
    """Authentication endpoint tests"""
    
    def test_login_success(self):
        """Test successful login with valid credentials"""
        response = requests.post(f"{API_URL}/auth/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        assert "user" in data, "No user info in response"
        assert data["user"]["username"] == ADMIN_USERNAME
        print(f"✓ Login successful for user: {ADMIN_USERNAME}")
        return data["access_token"]
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{API_URL}/auth/login", json={
            "username": "invalid_user",
            "password": "wrong_password"
        })
        assert response.status_code == 401, f"Should return 401 for invalid credentials"
        print("✓ Invalid credentials correctly rejected")
    
    def test_get_current_user(self, auth_headers):
        """Test getting current user info"""
        response = requests.get(f"{API_URL}/auth/me", headers=auth_headers)
        assert response.status_code == 200, f"Get me failed: {response.text}"
        data = response.json()
        assert "username" in data
        print(f"✓ Current user retrieved: {data.get('username')}")


class TestCustomers:
    """Customer CRUD tests"""
    
    def test_create_customer(self, auth_headers):
        """Test creating a new customer"""
        customer_data = {
            "name": f"TEST_عميل_اختبار_{uuid.uuid4().hex[:6]}",
            "phone": "0512345678",
            "email": "test@example.com",
            "address": "الرياض، السعودية",
            "notes": "عميل اختبار"
        }
        response = requests.post(f"{API_URL}/customers", json=customer_data, headers=auth_headers)
        assert response.status_code == 200, f"Create customer failed: {response.text}"
        data = response.json()
        assert data["name"] == customer_data["name"]
        assert "id" in data
        print(f"✓ Customer created: {data['name']} (ID: {data['id']})")
        return data
    
    def test_get_customers(self, auth_headers):
        """Test getting all customers"""
        response = requests.get(f"{API_URL}/customers", headers=auth_headers)
        assert response.status_code == 200, f"Get customers failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} customers")
    
    def test_search_customers(self, auth_headers):
        """Test searching customers"""
        response = requests.get(f"{API_URL}/customers", params={"search": "TEST_"}, headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Customer search works")


class TestSuppliers:
    """Supplier CRUD tests"""
    
    def test_create_supplier(self, auth_headers):
        """Test creating a new supplier"""
        supplier_data = {
            "name": f"TEST_مورد_اختبار_{uuid.uuid4().hex[:6]}",
            "phone": "0555555555",
            "email": "supplier@test.com",
            "address": "جدة، السعودية",
            "notes": "مورد اختبار"
        }
        response = requests.post(f"{API_URL}/suppliers", json=supplier_data, headers=auth_headers)
        assert response.status_code == 200, f"Create supplier failed: {response.text}"
        data = response.json()
        assert data["name"] == supplier_data["name"]
        print(f"✓ Supplier created: {data['name']}")
        return data
    
    def test_get_suppliers(self, auth_headers):
        """Test getting all suppliers"""
        response = requests.get(f"{API_URL}/suppliers", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved suppliers list")


class TestEmployees:
    """Employee CRUD tests"""
    
    def test_create_employee(self, auth_headers):
        """Test creating a new employee"""
        employee_data = {
            "name": f"TEST_موظف_اختبار_{uuid.uuid4().hex[:6]}",
            "phone": "0599999999",
            "email": "employee@test.com",
            "position": "محاسب",
            "salary": 5000,
            "notes": "موظف اختبار"
        }
        response = requests.post(f"{API_URL}/employees", json=employee_data, headers=auth_headers)
        assert response.status_code == 200, f"Create employee failed: {response.text}"
        data = response.json()
        assert data["name"] == employee_data["name"]
        print(f"✓ Employee created: {data['name']}")
        return data
    
    def test_get_employees(self, auth_headers):
        """Test getting all employees"""
        response = requests.get(f"{API_URL}/employees", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved employees list")


class TestSalesReps:
    """Sales Representative CRUD tests"""
    
    def test_create_sales_rep(self, auth_headers):
        """Test creating a new sales representative"""
        sales_rep_data = {
            "name": f"TEST_مندوب_اختبار_{uuid.uuid4().hex[:6]}",
            "phone": "0577777777",
            "email": "rep@test.com",
            "commission_rate": 5,
            "notes": "مندوب اختبار"
        }
        response = requests.post(f"{API_URL}/sales-reps", json=sales_rep_data, headers=auth_headers)
        assert response.status_code == 200, f"Create sales rep failed: {response.text}"
        data = response.json()
        assert data["name"] == sales_rep_data["name"]
        print(f"✓ Sales rep created: {data['name']}")
        return data
    
    def test_get_sales_reps(self, auth_headers):
        """Test getting all sales reps"""
        response = requests.get(f"{API_URL}/sales-reps", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved sales reps list")


class TestWarehouses:
    """Warehouse CRUD tests"""
    
    def test_create_warehouse(self, auth_headers):
        """Test creating a new warehouse"""
        warehouse_data = {
            "name": f"TEST_مستودع_اختبار_{uuid.uuid4().hex[:6]}",
            "code": f"WH{uuid.uuid4().hex[:4].upper()}",
            "location": "الدمام",
            "is_damaged": False,
            "notes": "مستودع اختبار"
        }
        response = requests.post(f"{API_URL}/warehouses", json=warehouse_data, headers=auth_headers)
        assert response.status_code == 200, f"Create warehouse failed: {response.text}"
        data = response.json()
        assert data["name"] == warehouse_data["name"]
        print(f"✓ Warehouse created: {data['name']} (Code: {data['code']})")
        return data
    
    def test_get_warehouses(self, auth_headers):
        """Test getting all warehouses"""
        response = requests.get(f"{API_URL}/warehouses", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} warehouses")


class TestProducts:
    """Product CRUD tests"""
    
    def test_create_product(self, auth_headers):
        """Test creating a new product"""
        product_data = {
            "name": f"TEST_منتج_اختبار_{uuid.uuid4().hex[:6]}",
            "barcode": f"BC{uuid.uuid4().hex[:8].upper()}",
            "category": "إلكترونيات",
            "unit": "قطعة",
            "purchase_price": 100,
            "sale_price": 150,
            "min_quantity": 5,
            "initial_quantity": 0,
            "notes": "منتج اختبار"
        }
        response = requests.post(f"{API_URL}/products", json=product_data, headers=auth_headers)
        assert response.status_code == 200, f"Create product failed: {response.text}"
        data = response.json()
        assert data["name"] == product_data["name"]
        print(f"✓ Product created: {data['name']} (Barcode: {data.get('barcode')})")
        return data
    
    def test_get_products(self, auth_headers):
        """Test getting all products"""
        response = requests.get(f"{API_URL}/products", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} products")
    
    def test_search_products_by_barcode(self, auth_headers):
        """Test searching products by barcode"""
        # First create a product with barcode
        product = self.test_create_product(auth_headers)
        barcode = product.get("barcode")
        if barcode:
            response = requests.get(f"{API_URL}/products/barcode/{barcode}", headers=auth_headers)
            assert response.status_code == 200, f"Search by barcode failed: {response.text}"
            data = response.json()
            assert data["barcode"] == barcode
            print(f"✓ Product found by barcode: {barcode}")


class TestExpenseCategories:
    """Expense Category CRUD tests"""
    
    def test_create_expense_category(self, auth_headers):
        """Test creating an expense category"""
        category_data = {
            "name": f"TEST_فئة_مصاريف_{uuid.uuid4().hex[:6]}"
        }
        response = requests.post(f"{API_URL}/expense-categories", json=category_data, headers=auth_headers)
        assert response.status_code == 200, f"Create category failed: {response.text}"
        data = response.json()
        assert data["name"] == category_data["name"]
        print(f"✓ Expense category created: {data['name']}")
        return data
    
    def test_get_expense_categories(self, auth_headers):
        """Test getting expense categories"""
        response = requests.get(f"{API_URL}/expense-categories", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved expense categories")


class TestExpenses:
    """Expense CRUD tests"""
    
    def test_create_expense(self, auth_headers):
        """Test creating an expense"""
        # First create a category
        cat_response = requests.post(f"{API_URL}/expense-categories", 
            json={"name": f"TEST_فئة_{uuid.uuid4().hex[:6]}"}, 
            headers=auth_headers)
        category = cat_response.json()
        
        expense_data = {
            "category_id": category["id"],
            "category_name": category["name"],
            "amount": 500,
            "description": "مصروف اختبار",
            "date": "2026-01-15",
            "notes": "ملاحظات اختبار"
        }
        response = requests.post(f"{API_URL}/expenses", json=expense_data, headers=auth_headers)
        assert response.status_code == 200, f"Create expense failed: {response.text}"
        data = response.json()
        assert data["amount"] == expense_data["amount"]
        print(f"✓ Expense created: ${data['amount']}")
        return data
    
    def test_get_expenses(self, auth_headers):
        """Test getting expenses"""
        response = requests.get(f"{API_URL}/expenses", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved expenses list")


class TestVouchers:
    """Voucher (قيود القبض والصرف) CRUD tests"""
    
    def test_create_receipt_voucher(self, auth_headers):
        """Test creating a receipt voucher (قيد قبض)"""
        voucher_data = {
            "type": "قبض",
            "amount": 1000,
            "description": "قيد قبض اختبار",
            "date": "2026-01-15",
            "notes": "قيد اختبار"
        }
        response = requests.post(f"{API_URL}/vouchers", json=voucher_data, headers=auth_headers)
        assert response.status_code == 200, f"Create voucher failed: {response.text}"
        data = response.json()
        assert data["type"] == "قبض"
        assert data["amount"] == 1000
        print(f"✓ Receipt voucher created: ${data['amount']}")
        return data
    
    def test_create_payment_voucher(self, auth_headers):
        """Test creating a payment voucher (قيد صرف)"""
        voucher_data = {
            "type": "صرف",
            "amount": 500,
            "description": "قيد صرف اختبار",
            "date": "2026-01-15",
            "notes": "قيد اختبار"
        }
        response = requests.post(f"{API_URL}/vouchers", json=voucher_data, headers=auth_headers)
        assert response.status_code == 200, f"Create voucher failed: {response.text}"
        data = response.json()
        assert data["type"] == "صرف"
        print(f"✓ Payment voucher created: ${data['amount']}")
        return data
    
    def test_get_vouchers(self, auth_headers):
        """Test getting vouchers"""
        response = requests.get(f"{API_URL}/vouchers", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Retrieved vouchers list")


class TestUsersManagement:
    """User management tests (Admin only)"""
    
    def test_get_users(self, auth_headers):
        """Test getting all users"""
        response = requests.get(f"{API_URL}/users", headers=auth_headers)
        assert response.status_code == 200, f"Get users failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} users")
    
    def test_create_limited_user(self, auth_headers):
        """Test creating a user with limited permissions (sale_invoices only)"""
        user_data = {
            "username": f"test_limited_{uuid.uuid4().hex[:6]}",
            "password": "test123",
            "full_name": "مستخدم محدود",
            "role": "user",
            "permissions": {
                "sale_invoices": True,
                "customers": False,
                "suppliers": False,
                "products": False,
                "warehouses": False,
                "purchase_invoices": False,
                "expenses": False,
                "vouchers": False,
                "returns": False,
                "reports": False,
                "employees": False,
                "sales_reps": False
            }
        }
        response = requests.post(f"{API_URL}/users", json=user_data, headers=auth_headers)
        assert response.status_code == 200, f"Create user failed: {response.text}"
        data = response.json()
        assert data["username"] == user_data["username"]
        assert data["permissions"]["sale_invoices"] == True
        assert data["permissions"].get("customers") != True
        print(f"✓ Limited user created: {data['username']} (sale_invoices only)")
        return data


class TestReports:
    """Reports endpoint tests"""
    
    def test_dashboard_stats(self, auth_headers):
        """Test getting dashboard stats"""
        response = requests.get(f"{API_URL}/reports/dashboard", headers=auth_headers)
        assert response.status_code == 200, f"Dashboard failed: {response.text}"
        data = response.json()
        assert "counts" in data
        assert "sales" in data
        assert "purchases" in data
        print(f"✓ Dashboard stats retrieved")
    
    def test_sales_report(self, auth_headers):
        """Test getting sales report"""
        response = requests.get(f"{API_URL}/reports/sales", headers=auth_headers)
        assert response.status_code == 200, f"Sales report failed: {response.text}"
        data = response.json()
        assert "invoices" in data
        assert "summary" in data
        print(f"✓ Sales report retrieved: {data['summary'].get('count', 0)} invoices")
    
    def test_purchases_report(self, auth_headers):
        """Test getting purchases report"""
        response = requests.get(f"{API_URL}/reports/purchases", headers=auth_headers)
        assert response.status_code == 200, f"Purchases report failed: {response.text}"
        data = response.json()
        assert "invoices" in data
        assert "summary" in data
        print(f"✓ Purchases report retrieved")
    
    def test_inventory_report(self, auth_headers):
        """Test getting inventory report"""
        response = requests.get(f"{API_URL}/reports/inventory", headers=auth_headers)
        assert response.status_code == 200, f"Inventory report failed: {response.text}"
        data = response.json()
        assert "stock" in data
        assert "summary" in data
        print(f"✓ Inventory report retrieved: {data['summary'].get('products_count', 0)} products")
    
    def test_profit_loss_report(self, auth_headers):
        """Test getting profit/loss report"""
        response = requests.get(f"{API_URL}/reports/profit-loss", headers=auth_headers)
        assert response.status_code == 200, f"P&L report failed: {response.text}"
        data = response.json()
        assert "revenue" in data
        assert "costs" in data
        assert "net_profit" in data
        print(f"✓ Profit/Loss report retrieved: Net profit ${data.get('net_profit', 0)}")
    
    def test_sales_reps_report(self, auth_headers):
        """Test getting sales reps report"""
        response = requests.get(f"{API_URL}/reports/sales-reps", headers=auth_headers)
        assert response.status_code == 200, f"Sales reps report failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Sales reps report retrieved: {len(data)} reps")


class TestStock:
    """Stock management tests"""
    
    def test_get_stock(self, auth_headers):
        """Test getting stock"""
        response = requests.get(f"{API_URL}/stock", headers=auth_headers)
        assert response.status_code == 200, f"Get stock failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved stock: {len(data)} items")
    
    def test_get_stock_alerts(self, auth_headers):
        """Test getting low stock alerts"""
        response = requests.get(f"{API_URL}/stock/alerts", headers=auth_headers)
        assert response.status_code == 200, f"Stock alerts failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Stock alerts: {len(data)} low stock items")


class TestSaleInvoices:
    """Sale invoice tests"""
    
    def test_get_sale_invoices(self, auth_headers):
        """Test getting sale invoices"""
        response = requests.get(f"{API_URL}/sale-invoices", headers=auth_headers)
        assert response.status_code == 200, f"Get sale invoices failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} sale invoices")
    
    def test_get_sale_invoices_with_date_filter(self, auth_headers):
        """Test getting sale invoices with date filter"""
        response = requests.get(f"{API_URL}/sale-invoices", 
            params={"from_date": "2026-01-01", "to_date": "2026-12-31"},
            headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Sale invoices date filter works")


class TestPurchaseInvoices:
    """Purchase invoice tests"""
    
    def test_get_purchase_invoices(self, auth_headers):
        """Test getting purchase invoices"""
        response = requests.get(f"{API_URL}/purchase-invoices", headers=auth_headers)
        assert response.status_code == 200, f"Get purchase invoices failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} purchase invoices")


class TestReturns:
    """Returns tests"""
    
    def test_get_returns(self, auth_headers):
        """Test getting returns"""
        response = requests.get(f"{API_URL}/returns", headers=auth_headers)
        assert response.status_code == 200, f"Get returns failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} returns")


class TestActivityLogs:
    """Activity logs tests (Admin only)"""
    
    def test_get_activity_logs(self, auth_headers):
        """Test getting activity logs"""
        response = requests.get(f"{API_URL}/activity-logs", headers=auth_headers)
        assert response.status_code == 200, f"Get activity logs failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} activity logs")


# ============== Fixtures ==============

@pytest.fixture(scope="session")
def auth_token():
    """Get authentication token for tests"""
    response = requests.post(f"{API_URL}/auth/login", json={
        "username": ADMIN_USERNAME,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip(f"Authentication failed: {response.text}")

@pytest.fixture(scope="session")
def auth_headers(auth_token):
    """Get authorization headers"""
    return {"Authorization": f"Bearer {auth_token}"}


# ============== Cleanup ==============

@pytest.fixture(scope="session", autouse=True)
def cleanup_test_data(auth_headers):
    """Cleanup TEST_ prefixed data after all tests complete"""
    yield
    # Note: Cleanup would be done here if needed
    # For now we keep test data for inspection
    print("\n\n✓ All tests completed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
