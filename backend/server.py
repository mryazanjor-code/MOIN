from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from fastapi.responses import StreamingResponse
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, validator
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from bson import ObjectId
import io
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'moin-trade-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Create the main app
app = FastAPI(title="MOIN International Trade ERP")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== Helper Functions ==============

def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable format"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(d) for d in doc]
    if isinstance(doc, dict):
        result = {}
        for key, value in doc.items():
            if key == '_id':
                result['id'] = str(value)
            elif isinstance(value, ObjectId):
                result[key] = str(value)
            elif isinstance(value, datetime):
                result[key] = value.isoformat()
            elif isinstance(value, dict):
                result[key] = serialize_doc(value)
            elif isinstance(value, list):
                result[key] = serialize_doc(value)
            else:
                result[key] = value
        return result
    return doc

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="بيانات الاعتماد غير صالحة")
        # Try to find user by id first, then by _id
        user = await db.users.find_one({"id": user_id})
        if user is None:
            # Try with ObjectId if user_id looks like a MongoDB ObjectId
            try:
                user = await db.users.find_one({"_id": ObjectId(user_id)})
            except:
                pass
        if user is None:
            raise HTTPException(status_code=401, detail="المستخدم غير موجود")
        return serialize_doc(user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="بيانات الاعتماد غير صالحة")

async def require_admin(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="هذا الإجراء يتطلب صلاحيات المدير")
    return current_user

async def log_activity(user_id: str, username: str, action: str, details: str, entity_type: str = None, entity_id: str = None):
    """Log user activity"""
    activity = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "username": username,
        "action": action,
        "details": details,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ip_address": None
    }
    await db.activity_logs.insert_one(activity)

def generate_invoice_number(prefix: str, warehouse_code: str = None) -> str:
    """Generate smart invoice number"""
    now = datetime.now(timezone.utc)
    date_part = now.strftime("%Y%m%d")
    time_part = now.strftime("%H%M%S")
    wh_part = f"-{warehouse_code}" if warehouse_code else ""
    return f"{prefix}{wh_part}-{date_part}-{time_part}"

# ============== Pydantic Models ==============

class LoginRequest(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    role: str = "user"
    permissions: Dict[str, bool] = {}

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    permissions: Optional[Dict[str, bool]] = None
    is_active: Optional[bool] = None

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class SupplierCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class EmployeeCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    position: Optional[str] = None
    salary: Optional[float] = 0
    hire_date: Optional[str] = None
    notes: Optional[str] = None

class SalesRepCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    commission_rate: Optional[float] = 0
    notes: Optional[str] = None

class ProductCreate(BaseModel):
    name: str
    barcode: Optional[str] = None
    category: Optional[str] = None
    unit: str = "قطعة"
    purchase_price: float = 0
    sale_price: float = 0
    min_quantity: int = 0
    initial_quantity: int = 0
    warehouse_id: Optional[str] = None
    notes: Optional[str] = None

class WarehouseCreate(BaseModel):
    name: str
    code: str
    location: Optional[str] = None
    is_damaged: bool = False
    notes: Optional[str] = None

class SaleInvoiceItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    total: float

class SaleInvoiceCreate(BaseModel):
    customer_id: str
    customer_name: str
    sales_rep_id: str
    sales_rep_name: str
    warehouse_id: str
    warehouse_name: str
    items: List[SaleInvoiceItem]
    subtotal: float
    discount: float = 0
    total: float
    payment_status: str = "غير مدفوع"
    notes: Optional[str] = None

class PurchaseInvoiceItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    total: float

class PurchaseInvoiceCreate(BaseModel):
    supplier_id: str
    supplier_name: str
    warehouse_id: str
    warehouse_name: str
    items: List[PurchaseInvoiceItem]
    subtotal: float
    discount: float = 0
    total: float
    payment_status: str = "غير مدفوع"
    notes: Optional[str] = None

class ExpenseCategoryCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None

class ExpenseCreate(BaseModel):
    category_id: str
    category_name: str
    amount: float
    description: str
    date: str
    notes: Optional[str] = None

class VoucherCreate(BaseModel):
    type: str  # "قبض" or "صرف"
    amount: float
    description: str
    related_entity: Optional[str] = None
    related_entity_id: Optional[str] = None
    date: str
    notes: Optional[str] = None

class StockTransferCreate(BaseModel):
    from_warehouse_id: str
    to_warehouse_id: str
    product_id: str
    quantity: int
    reason: Optional[str] = None

class ReturnCreate(BaseModel):
    sales_rep_id: str
    sales_rep_name: str
    sale_invoice_id: Optional[str] = None
    items: List[SaleInvoiceItem]
    total: float
    reason: str
    notes: Optional[str] = None

# ============== Auth Routes ==============

@api_router.post("/auth/login")
async def login(request: LoginRequest):
    user = await db.users.find_one({"username": request.username})
    if not user or not verify_password(request.password, user["password"]):
        raise HTTPException(status_code=401, detail="اسم المستخدم أو كلمة المرور غير صحيحة")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="هذا الحساب معطل")
    
    user_id = user.get("id") or str(user.get("_id"))
    user_role = user.get("role", "admin" if user.get("is_admin") else "user")
    
    token = create_access_token({"sub": user_id, "role": user_role})
    
    await log_activity(user_id, user["username"], "تسجيل دخول", "تم تسجيل الدخول بنجاح")
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_doc(user)
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_data = dict(current_user)
    user_data.pop('password', None)
    return user_data

@api_router.post("/auth/change-password")
async def change_password(request: PasswordChange, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]})
    if not verify_password(request.old_password, user["password"]):
        raise HTTPException(status_code=400, detail="كلمة المرور الحالية غير صحيحة")
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"password": hash_password(request.new_password)}}
    )
    
    await log_activity(current_user["id"], current_user["username"], "تغيير كلمة المرور", "تم تغيير كلمة المرور")
    
    return {"message": "تم تغيير كلمة المرور بنجاح"}

# ============== User Management Routes (Admin Only) ==============

@api_router.get("/users")
async def get_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"password": 0}).to_list(1000)
    return serialize_doc(users)

@api_router.post("/users")
async def create_user(user: UserCreate, admin: dict = Depends(require_admin)):
    existing = await db.users.find_one({"username": user.username})
    if existing:
        raise HTTPException(status_code=400, detail="اسم المستخدم موجود مسبقاً")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "username": user.username,
        "password": hash_password(user.password),
        "full_name": user.full_name,
        "role": user.role,
        "permissions": user.permissions,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin["id"]
    }
    
    await db.users.insert_one(user_doc)
    
    await log_activity(admin["id"], admin["username"], "إنشاء مستخدم", f"تم إنشاء المستخدم: {user.username}", "user", user_doc["id"])
    
    user_doc.pop("password")
    return serialize_doc(user_doc)

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, user: UserUpdate, admin: dict = Depends(require_admin)):
    update_data = {k: v for k, v in user.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.users.update_one({"id": user_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    await log_activity(admin["id"], admin["username"], "تحديث مستخدم", f"تم تحديث المستخدم: {user_id}", "user", user_id)
    
    return {"message": "تم تحديث المستخدم بنجاح"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(require_admin)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    if user.get("role") == "admin":
        admin_count = await db.users.count_documents({"role": "admin"})
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="لا يمكن حذف آخر مدير في النظام")
    
    await db.users.delete_one({"id": user_id})
    
    await log_activity(admin["id"], admin["username"], "حذف مستخدم", f"تم حذف المستخدم: {user['username']}", "user", user_id)
    
    return {"message": "تم حذف المستخدم بنجاح"}

@api_router.post("/users/{user_id}/reset-password")
async def reset_user_password(user_id: str, admin: dict = Depends(require_admin)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    new_password = "123456"
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"password": hash_password(new_password)}}
    )
    
    await log_activity(admin["id"], admin["username"], "إعادة تعيين كلمة المرور", f"تم إعادة تعيين كلمة مرور: {user['username']}", "user", user_id)
    
    return {"message": "تم إعادة تعيين كلمة المرور إلى: 123456"}

# ============== Customers Routes ==============

@api_router.get("/customers")
async def get_customers(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    customers = await db.customers.find(query).to_list(1000)
    return serialize_doc(customers)

@api_router.post("/customers")
async def create_customer(customer: CustomerCreate, current_user: dict = Depends(get_current_user)):
    customer_doc = {
        "id": str(uuid.uuid4()),
        **customer.model_dump(),
        "balance": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.customers.insert_one(customer_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة عميل", f"تم إضافة العميل: {customer.name}", "customer", customer_doc["id"])
    return serialize_doc(customer_doc)

@api_router.put("/customers/{customer_id}")
async def update_customer(customer_id: str, customer: CustomerCreate, current_user: dict = Depends(get_current_user)):
    update_data = customer.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.customers.update_one({"id": customer_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="العميل غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث عميل", f"تم تحديث العميل: {customer.name}", "customer", customer_id)
    return {"message": "تم تحديث العميل بنجاح"}

@api_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.customers.delete_one({"id": customer_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="العميل غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف عميل", f"تم حذف العميل: {customer_id}", "customer", customer_id)
    return {"message": "تم حذف العميل بنجاح"}

# ============== Suppliers Routes ==============

@api_router.get("/suppliers")
async def get_suppliers(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    suppliers = await db.suppliers.find(query).to_list(1000)
    return serialize_doc(suppliers)

@api_router.post("/suppliers")
async def create_supplier(supplier: SupplierCreate, current_user: dict = Depends(get_current_user)):
    supplier_doc = {
        "id": str(uuid.uuid4()),
        **supplier.model_dump(),
        "balance": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.suppliers.insert_one(supplier_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة مورد", f"تم إضافة المورد: {supplier.name}", "supplier", supplier_doc["id"])
    return serialize_doc(supplier_doc)

@api_router.put("/suppliers/{supplier_id}")
async def update_supplier(supplier_id: str, supplier: SupplierCreate, current_user: dict = Depends(get_current_user)):
    update_data = supplier.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.suppliers.update_one({"id": supplier_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="المورد غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث مورد", f"تم تحديث المورد: {supplier.name}", "supplier", supplier_id)
    return {"message": "تم تحديث المورد بنجاح"}

@api_router.delete("/suppliers/{supplier_id}")
async def delete_supplier(supplier_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.suppliers.delete_one({"id": supplier_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المورد غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف مورد", f"تم حذف المورد: {supplier_id}", "supplier", supplier_id)
    return {"message": "تم حذف المورد بنجاح"}

# ============== Employees Routes ==============

@api_router.get("/employees")
async def get_employees(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    employees = await db.employees.find(query).to_list(1000)
    return serialize_doc(employees)

@api_router.post("/employees")
async def create_employee(employee: EmployeeCreate, current_user: dict = Depends(get_current_user)):
    employee_doc = {
        "id": str(uuid.uuid4()),
        **employee.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.employees.insert_one(employee_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة موظف", f"تم إضافة الموظف: {employee.name}", "employee", employee_doc["id"])
    return serialize_doc(employee_doc)

@api_router.put("/employees/{employee_id}")
async def update_employee(employee_id: str, employee: EmployeeCreate, current_user: dict = Depends(get_current_user)):
    update_data = employee.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.employees.update_one({"id": employee_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث موظف", f"تم تحديث الموظف: {employee.name}", "employee", employee_id)
    return {"message": "تم تحديث الموظف بنجاح"}

@api_router.delete("/employees/{employee_id}")
async def delete_employee(employee_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.employees.delete_one({"id": employee_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف موظف", f"تم حذف الموظف: {employee_id}", "employee", employee_id)
    return {"message": "تم حذف الموظف بنجاح"}

# ============== Sales Representatives Routes ==============

@api_router.get("/sales-reps")
async def get_sales_reps(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    sales_reps = await db.sales_reps.find(query).to_list(1000)
    return serialize_doc(sales_reps)

@api_router.post("/sales-reps")
async def create_sales_rep(sales_rep: SalesRepCreate, current_user: dict = Depends(get_current_user)):
    sales_rep_doc = {
        "id": str(uuid.uuid4()),
        **sales_rep.model_dump(),
        "total_sales": 0,
        "total_returns": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.sales_reps.insert_one(sales_rep_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة مندوب", f"تم إضافة المندوب: {sales_rep.name}", "sales_rep", sales_rep_doc["id"])
    return serialize_doc(sales_rep_doc)

@api_router.put("/sales-reps/{sales_rep_id}")
async def update_sales_rep(sales_rep_id: str, sales_rep: SalesRepCreate, current_user: dict = Depends(get_current_user)):
    update_data = sales_rep.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.sales_reps.update_one({"id": sales_rep_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="المندوب غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث مندوب", f"تم تحديث المندوب: {sales_rep.name}", "sales_rep", sales_rep_id)
    return {"message": "تم تحديث المندوب بنجاح"}

@api_router.delete("/sales-reps/{sales_rep_id}")
async def delete_sales_rep(sales_rep_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.sales_reps.delete_one({"id": sales_rep_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المندوب غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف مندوب", f"تم حذف المندوب: {sales_rep_id}", "sales_rep", sales_rep_id)
    return {"message": "تم حذف المندوب بنجاح"}

# ============== Products Routes ==============

@api_router.get("/products")
async def get_products(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None,
    category: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"barcode": {"$regex": search, "$options": "i"}}
        ]
    if category:
        query["category"] = category
    products = await db.products.find(query).to_list(1000)
    return serialize_doc(products)

@api_router.get("/products/{product_id}")
async def get_product(product_id: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="المنتج غير موجود")
    return serialize_doc(product)

@api_router.get("/products/barcode/{barcode}")
async def get_product_by_barcode(barcode: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"barcode": barcode})
    if not product:
        raise HTTPException(status_code=404, detail="المنتج غير موجود")
    return serialize_doc(product)

@api_router.post("/products")
async def create_product(product: ProductCreate, current_user: dict = Depends(get_current_user)):
    if product.barcode:
        existing = await db.products.find_one({"barcode": product.barcode})
        if existing:
            raise HTTPException(status_code=400, detail="الباركود موجود مسبقاً")
    
    product_data = product.model_dump()
    initial_quantity = product_data.pop('initial_quantity', 0)
    warehouse_id = product_data.pop('warehouse_id', None)
    
    product_doc = {
        "id": str(uuid.uuid4()),
        **product_data,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.products.insert_one(product_doc)
    
    # Add initial stock if quantity and warehouse provided
    if initial_quantity > 0 and warehouse_id:
        stock_doc = {
            "id": str(uuid.uuid4()),
            "warehouse_id": warehouse_id,
            "product_id": product_doc["id"],
            "quantity": initial_quantity,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.stock.insert_one(stock_doc)
    
    await log_activity(current_user["id"], current_user["username"], "إضافة منتج", f"تم إضافة المنتج: {product.name} (كمية مبدئية: {initial_quantity})", "product", product_doc["id"])
    return serialize_doc(product_doc)

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, product: ProductCreate, current_user: dict = Depends(get_current_user)):
    if product.barcode:
        existing = await db.products.find_one({"barcode": product.barcode, "id": {"$ne": product_id}})
        if existing:
            raise HTTPException(status_code=400, detail="الباركود موجود مسبقاً")
    
    update_data = product.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="المنتج غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث منتج", f"تم تحديث المنتج: {product.name}", "product", product_id)
    return {"message": "تم تحديث المنتج بنجاح"}

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المنتج غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف منتج", f"تم حذف المنتج: {product_id}", "product", product_id)
    return {"message": "تم حذف المنتج بنجاح"}

# ============== Warehouses Routes ==============

@api_router.get("/warehouses")
async def get_warehouses(
    current_user: dict = Depends(get_current_user),
    include_damaged: bool = True
):
    query = {}
    if not include_damaged:
        query["is_damaged"] = False
    warehouses = await db.warehouses.find(query).to_list(1000)
    return serialize_doc(warehouses)

@api_router.post("/warehouses")
async def create_warehouse(warehouse: WarehouseCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.warehouses.find_one({"code": warehouse.code})
    if existing:
        raise HTTPException(status_code=400, detail="رمز المستودع موجود مسبقاً")
    
    warehouse_doc = {
        "id": str(uuid.uuid4()),
        **warehouse.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.warehouses.insert_one(warehouse_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة مستودع", f"تم إضافة المستودع: {warehouse.name}", "warehouse", warehouse_doc["id"])
    return serialize_doc(warehouse_doc)

@api_router.put("/warehouses/{warehouse_id}")
async def update_warehouse(warehouse_id: str, warehouse: WarehouseCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.warehouses.find_one({"code": warehouse.code, "id": {"$ne": warehouse_id}})
    if existing:
        raise HTTPException(status_code=400, detail="رمز المستودع موجود مسبقاً")
    
    update_data = warehouse.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.warehouses.update_one({"id": warehouse_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="المستودع غير موجود")
    await log_activity(current_user["id"], current_user["username"], "تحديث مستودع", f"تم تحديث المستودع: {warehouse.name}", "warehouse", warehouse_id)
    return {"message": "تم تحديث المستودع بنجاح"}

@api_router.delete("/warehouses/{warehouse_id}")
async def delete_warehouse(warehouse_id: str, current_user: dict = Depends(get_current_user)):
    stock = await db.stock.find_one({"warehouse_id": warehouse_id, "quantity": {"$gt": 0}})
    if stock:
        raise HTTPException(status_code=400, detail="لا يمكن حذف مستودع يحتوي على مخزون")
    
    result = await db.warehouses.delete_one({"id": warehouse_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المستودع غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف مستودع", f"تم حذف المستودع: {warehouse_id}", "warehouse", warehouse_id)
    return {"message": "تم حذف المستودع بنجاح"}

# ============== Stock Management ==============

@api_router.get("/stock")
async def get_stock(
    current_user: dict = Depends(get_current_user),
    warehouse_id: Optional[str] = None,
    product_id: Optional[str] = None,
    low_stock_only: bool = False
):
    pipeline = [
        {"$lookup": {
            "from": "products",
            "localField": "product_id",
            "foreignField": "id",
            "as": "product"
        }},
        {"$unwind": "$product"},
        {"$lookup": {
            "from": "warehouses",
            "localField": "warehouse_id",
            "foreignField": "id",
            "as": "warehouse"
        }},
        {"$unwind": "$warehouse"}
    ]
    
    match_stage = {}
    if warehouse_id:
        match_stage["warehouse_id"] = warehouse_id
    if product_id:
        match_stage["product_id"] = product_id
    if match_stage:
        pipeline.insert(0, {"$match": match_stage})
    
    if low_stock_only:
        pipeline.append({"$match": {"$expr": {"$lte": ["$quantity", "$product.min_quantity"]}}})
    
    pipeline.append({"$project": {
        "_id": 0,
        "id": 1,
        "product_id": 1,
        "warehouse_id": 1,
        "quantity": 1,
        "product_name": "$product.name",
        "product_barcode": "$product.barcode",
        "min_quantity": "$product.min_quantity",
        "warehouse_name": "$warehouse.name",
        "warehouse_code": "$warehouse.code",
        "is_low_stock": {"$lte": ["$quantity", "$product.min_quantity"]}
    }})
    
    stock = await db.stock.aggregate(pipeline).to_list(1000)
    return stock

@api_router.get("/stock/alerts")
async def get_stock_alerts(current_user: dict = Depends(get_current_user)):
    """Get products with low stock"""
    pipeline = [
        {"$lookup": {
            "from": "products",
            "localField": "product_id",
            "foreignField": "id",
            "as": "product"
        }},
        {"$unwind": "$product"},
        {"$lookup": {
            "from": "warehouses",
            "localField": "warehouse_id",
            "foreignField": "id",
            "as": "warehouse"
        }},
        {"$unwind": "$warehouse"},
        {"$match": {"$expr": {"$lte": ["$quantity", "$product.min_quantity"]}}},
        {"$project": {
            "_id": 0,
            "product_id": 1,
            "product_name": "$product.name",
            "warehouse_id": 1,
            "warehouse_name": "$warehouse.name",
            "quantity": 1,
            "min_quantity": "$product.min_quantity"
        }}
    ]
    alerts = await db.stock.aggregate(pipeline).to_list(100)
    return alerts

@api_router.post("/stock/transfer")
async def transfer_stock(transfer: StockTransferCreate, current_user: dict = Depends(get_current_user)):
    """Transfer stock between warehouses (including to damaged warehouse)"""
    # Check source stock
    source_stock = await db.stock.find_one({
        "warehouse_id": transfer.from_warehouse_id,
        "product_id": transfer.product_id
    })
    
    if not source_stock or source_stock["quantity"] < transfer.quantity:
        raise HTTPException(status_code=400, detail="الكمية المطلوبة غير متوفرة في المستودع المصدر")
    
    # Get product and warehouse info
    product = await db.products.find_one({"id": transfer.product_id})
    from_warehouse = await db.warehouses.find_one({"id": transfer.from_warehouse_id})
    to_warehouse = await db.warehouses.find_one({"id": transfer.to_warehouse_id})
    
    # Deduct from source
    await db.stock.update_one(
        {"warehouse_id": transfer.from_warehouse_id, "product_id": transfer.product_id},
        {"$inc": {"quantity": -transfer.quantity}}
    )
    
    # Add to destination
    await db.stock.update_one(
        {"warehouse_id": transfer.to_warehouse_id, "product_id": transfer.product_id},
        {"$inc": {"quantity": transfer.quantity}},
        upsert=True
    )
    
    # Ensure the upserted document has required fields
    await db.stock.update_one(
        {"warehouse_id": transfer.to_warehouse_id, "product_id": transfer.product_id, "id": {"$exists": False}},
        {"$set": {"id": str(uuid.uuid4())}}
    )
    
    # Log transfer
    transfer_doc = {
        "id": str(uuid.uuid4()),
        "from_warehouse_id": transfer.from_warehouse_id,
        "from_warehouse_name": from_warehouse["name"],
        "to_warehouse_id": transfer.to_warehouse_id,
        "to_warehouse_name": to_warehouse["name"],
        "product_id": transfer.product_id,
        "product_name": product["name"],
        "quantity": transfer.quantity,
        "reason": transfer.reason,
        "value": transfer.quantity * product.get("purchase_price", 0),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.stock_transfers.insert_one(transfer_doc)
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "نقل مخزون", 
        f"تم نقل {transfer.quantity} من {product['name']} من {from_warehouse['name']} إلى {to_warehouse['name']}",
        "stock_transfer",
        transfer_doc["id"]
    )
    
    return serialize_doc(transfer_doc)

# ============== Sale Invoices Routes ==============

@api_router.get("/sale-invoices")
async def get_sale_invoices(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None,
    customer_id: Optional[str] = None,
    sales_rep_id: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"invoice_number": {"$regex": search, "$options": "i"}},
            {"customer_name": {"$regex": search, "$options": "i"}},
            {"sales_rep_name": {"$regex": search, "$options": "i"}}
        ]
    if customer_id:
        query["customer_id"] = customer_id
    if sales_rep_id:
        query["sales_rep_id"] = sales_rep_id
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    
    invoices = await db.sale_invoices.find(query).sort("created_at", -1).to_list(1000)
    return serialize_doc(invoices)

@api_router.get("/sale-invoices/{invoice_id}")
async def get_sale_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    invoice = await db.sale_invoices.find_one({"id": invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="الفاتورة غير موجودة")
    return serialize_doc(invoice)

@api_router.post("/sale-invoices")
async def create_sale_invoice(invoice: SaleInvoiceCreate, current_user: dict = Depends(get_current_user)):
    # Validate stock availability
    for item in invoice.items:
        stock = await db.stock.find_one({
            "warehouse_id": invoice.warehouse_id,
            "product_id": item.product_id
        })
        if not stock or stock["quantity"] < item.quantity:
            raise HTTPException(
                status_code=400, 
                detail=f"الكمية المطلوبة من {item.product_name} غير متوفرة في المستودع"
            )
    
    # Get warehouse code for invoice number
    warehouse = await db.warehouses.find_one({"id": invoice.warehouse_id})
    warehouse_code = warehouse["code"] if warehouse else "WH"
    
    invoice_doc = {
        "id": str(uuid.uuid4()),
        "invoice_number": generate_invoice_number("SAL", warehouse_code),
        **invoice.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    # Deduct stock
    for item in invoice.items:
        await db.stock.update_one(
            {"warehouse_id": invoice.warehouse_id, "product_id": item.product_id},
            {"$inc": {"quantity": -item.quantity}}
        )
    
    # Update customer balance
    await db.customers.update_one(
        {"id": invoice.customer_id},
        {"$inc": {"balance": invoice.total}}
    )
    
    # Update sales rep stats
    await db.sales_reps.update_one(
        {"id": invoice.sales_rep_id},
        {"$inc": {"total_sales": invoice.total}}
    )
    
    await db.sale_invoices.insert_one(invoice_doc)
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "إنشاء فاتورة بيع", 
        f"تم إنشاء الفاتورة: {invoice_doc['invoice_number']}",
        "sale_invoice",
        invoice_doc["id"]
    )
    
    return serialize_doc(invoice_doc)

@api_router.delete("/sale-invoices/{invoice_id}")
async def delete_sale_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    invoice = await db.sale_invoices.find_one({"id": invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="الفاتورة غير موجودة")
    
    # Restore stock
    for item in invoice["items"]:
        await db.stock.update_one(
            {"warehouse_id": invoice["warehouse_id"], "product_id": item["product_id"]},
            {"$inc": {"quantity": item["quantity"]}}
        )
    
    # Update customer balance
    await db.customers.update_one(
        {"id": invoice["customer_id"]},
        {"$inc": {"balance": -invoice["total"]}}
    )
    
    # Update sales rep stats
    await db.sales_reps.update_one(
        {"id": invoice["sales_rep_id"]},
        {"$inc": {"total_sales": -invoice["total"]}}
    )
    
    await db.sale_invoices.delete_one({"id": invoice_id})
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "حذف فاتورة بيع", 
        f"تم حذف الفاتورة: {invoice['invoice_number']}",
        "sale_invoice",
        invoice_id
    )
    
    return {"message": "تم حذف الفاتورة بنجاح"}

# ============== Purchase Invoices Routes ==============

@api_router.get("/purchase-invoices")
async def get_purchase_invoices(
    current_user: dict = Depends(get_current_user),
    search: Optional[str] = None,
    supplier_id: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if search:
        query["$or"] = [
            {"invoice_number": {"$regex": search, "$options": "i"}},
            {"supplier_name": {"$regex": search, "$options": "i"}}
        ]
    if supplier_id:
        query["supplier_id"] = supplier_id
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    
    invoices = await db.purchase_invoices.find(query).sort("created_at", -1).to_list(1000)
    return serialize_doc(invoices)

@api_router.get("/purchase-invoices/{invoice_id}")
async def get_purchase_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    invoice = await db.purchase_invoices.find_one({"id": invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="الفاتورة غير موجودة")
    return serialize_doc(invoice)

@api_router.post("/purchase-invoices")
async def create_purchase_invoice(invoice: PurchaseInvoiceCreate, current_user: dict = Depends(get_current_user)):
    warehouse = await db.warehouses.find_one({"id": invoice.warehouse_id})
    warehouse_code = warehouse["code"] if warehouse else "WH"
    
    invoice_doc = {
        "id": str(uuid.uuid4()),
        "invoice_number": generate_invoice_number("PUR", warehouse_code),
        **invoice.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    # Add stock
    for item in invoice.items:
        existing_stock = await db.stock.find_one({
            "warehouse_id": invoice.warehouse_id,
            "product_id": item.product_id
        })
        
        if existing_stock:
            await db.stock.update_one(
                {"warehouse_id": invoice.warehouse_id, "product_id": item.product_id},
                {"$inc": {"quantity": item.quantity}}
            )
        else:
            await db.stock.insert_one({
                "id": str(uuid.uuid4()),
                "warehouse_id": invoice.warehouse_id,
                "product_id": item.product_id,
                "quantity": item.quantity
            })
    
    # Update supplier balance
    await db.suppliers.update_one(
        {"id": invoice.supplier_id},
        {"$inc": {"balance": invoice.total}}
    )
    
    await db.purchase_invoices.insert_one(invoice_doc)
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "إنشاء فاتورة شراء", 
        f"تم إنشاء الفاتورة: {invoice_doc['invoice_number']}",
        "purchase_invoice",
        invoice_doc["id"]
    )
    
    return serialize_doc(invoice_doc)

@api_router.delete("/purchase-invoices/{invoice_id}")
async def delete_purchase_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    invoice = await db.purchase_invoices.find_one({"id": invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="الفاتورة غير موجودة")
    
    # Deduct stock
    for item in invoice["items"]:
        await db.stock.update_one(
            {"warehouse_id": invoice["warehouse_id"], "product_id": item["product_id"]},
            {"$inc": {"quantity": -item["quantity"]}}
        )
    
    # Update supplier balance
    await db.suppliers.update_one(
        {"id": invoice["supplier_id"]},
        {"$inc": {"balance": -invoice["total"]}}
    )
    
    await db.purchase_invoices.delete_one({"id": invoice_id})
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "حذف فاتورة شراء", 
        f"تم حذف الفاتورة: {invoice['invoice_number']}",
        "purchase_invoice",
        invoice_id
    )
    
    return {"message": "تم حذف الفاتورة بنجاح"}

# ============== Expense Categories Routes ==============

@api_router.get("/expense-categories")
async def get_expense_categories(current_user: dict = Depends(get_current_user)):
    categories = await db.expense_categories.find().to_list(1000)
    return serialize_doc(categories)

@api_router.post("/expense-categories")
async def create_expense_category(category: ExpenseCategoryCreate, current_user: dict = Depends(get_current_user)):
    category_doc = {
        "id": str(uuid.uuid4()),
        **category.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.expense_categories.insert_one(category_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة فئة مصاريف", f"تم إضافة الفئة: {category.name}", "expense_category", category_doc["id"])
    return serialize_doc(category_doc)

@api_router.delete("/expense-categories/{category_id}")
async def delete_expense_category(category_id: str, current_user: dict = Depends(get_current_user)):
    # Check if category has expenses
    expense = await db.expenses.find_one({"category_id": category_id})
    if expense:
        raise HTTPException(status_code=400, detail="لا يمكن حذف فئة تحتوي على مصاريف")
    
    # Check if category has subcategories
    subcategory = await db.expense_categories.find_one({"parent_id": category_id})
    if subcategory:
        raise HTTPException(status_code=400, detail="لا يمكن حذف فئة تحتوي على فئات فرعية")
    
    result = await db.expense_categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الفئة غير موجودة")
    
    await log_activity(current_user["id"], current_user["username"], "حذف فئة مصاريف", f"تم حذف الفئة: {category_id}", "expense_category", category_id)
    return {"message": "تم حذف الفئة بنجاح"}

# ============== Expenses Routes ==============

@api_router.get("/expenses")
async def get_expenses(
    current_user: dict = Depends(get_current_user),
    category_id: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if category_id:
        query["category_id"] = category_id
    if from_date:
        query["date"] = {"$gte": from_date}
    if to_date:
        if "date" in query:
            query["date"]["$lte"] = to_date
        else:
            query["date"] = {"$lte": to_date}
    
    expenses = await db.expenses.find(query).sort("date", -1).to_list(1000)
    return serialize_doc(expenses)

@api_router.post("/expenses")
async def create_expense(expense: ExpenseCreate, current_user: dict = Depends(get_current_user)):
    expense_doc = {
        "id": str(uuid.uuid4()),
        **expense.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.expenses.insert_one(expense_doc)
    await log_activity(current_user["id"], current_user["username"], "إضافة مصروف", f"تم إضافة مصروف بقيمة: ${expense.amount}", "expense", expense_doc["id"])
    return serialize_doc(expense_doc)

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.expenses.delete_one({"id": expense_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المصروف غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف مصروف", f"تم حذف المصروف: {expense_id}", "expense", expense_id)
    return {"message": "تم حذف المصروف بنجاح"}

# ============== Vouchers Routes (قيود القبض والصرف) ==============

@api_router.get("/vouchers")
async def get_vouchers(
    current_user: dict = Depends(get_current_user),
    voucher_type: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if voucher_type:
        query["type"] = voucher_type
    if from_date:
        query["date"] = {"$gte": from_date}
    if to_date:
        if "date" in query:
            query["date"]["$lte"] = to_date
        else:
            query["date"] = {"$lte": to_date}
    
    vouchers = await db.vouchers.find(query).sort("date", -1).to_list(1000)
    return serialize_doc(vouchers)

@api_router.post("/vouchers")
async def create_voucher(voucher: VoucherCreate, current_user: dict = Depends(get_current_user)):
    voucher_doc = {
        "id": str(uuid.uuid4()),
        "voucher_number": generate_invoice_number("VCH" if voucher.type == "قبض" else "DIS"),
        **voucher.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    await db.vouchers.insert_one(voucher_doc)
    
    action_type = "قيد قبض" if voucher.type == "قبض" else "قيد صرف"
    await log_activity(current_user["id"], current_user["username"], f"إنشاء {action_type}", f"تم إنشاء {action_type} بقيمة: ${voucher.amount}", "voucher", voucher_doc["id"])
    
    return serialize_doc(voucher_doc)

@api_router.delete("/vouchers/{voucher_id}")
async def delete_voucher(voucher_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.vouchers.delete_one({"id": voucher_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="القيد غير موجود")
    await log_activity(current_user["id"], current_user["username"], "حذف قيد", f"تم حذف القيد: {voucher_id}", "voucher", voucher_id)
    return {"message": "تم حذف القيد بنجاح"}

# ============== Returns Routes (مرتجعات) ==============

@api_router.get("/returns")
async def get_returns(
    current_user: dict = Depends(get_current_user),
    sales_rep_id: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if sales_rep_id:
        query["sales_rep_id"] = sales_rep_id
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    
    returns = await db.returns.find(query).sort("created_at", -1).to_list(1000)
    return serialize_doc(returns)

@api_router.post("/returns")
async def create_return(return_data: ReturnCreate, current_user: dict = Depends(get_current_user)):
    return_doc = {
        "id": str(uuid.uuid4()),
        "return_number": generate_invoice_number("RET"),
        **return_data.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    # Update sales rep returns
    await db.sales_reps.update_one(
        {"id": return_data.sales_rep_id},
        {"$inc": {"total_returns": return_data.total}}
    )
    
    await db.returns.insert_one(return_doc)
    
    await log_activity(
        current_user["id"], 
        current_user["username"], 
        "إنشاء مرتجع", 
        f"تم إنشاء مرتجع بقيمة: ${return_data.total}",
        "return",
        return_doc["id"]
    )
    
    return serialize_doc(return_doc)

# ============== Activity Log Routes (Admin Only) ==============

@api_router.get("/activity-logs")
async def get_activity_logs(
    admin: dict = Depends(require_admin),
    user_id: Optional[str] = None,
    action: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    limit: int = 100
):
    query = {}
    if user_id:
        query["user_id"] = user_id
    if action:
        query["action"] = {"$regex": action, "$options": "i"}
    if from_date:
        query["timestamp"] = {"$gte": from_date}
    if to_date:
        if "timestamp" in query:
            query["timestamp"]["$lte"] = to_date
        else:
            query["timestamp"] = {"$lte": to_date}
    
    logs = await db.activity_logs.find(query).sort("timestamp", -1).limit(limit).to_list(limit)
    return serialize_doc(logs)

# ============== Reports Routes ==============

@api_router.get("/reports/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Today's date range
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_str = today.isoformat()
    
    # This month's date range
    month_start = today.replace(day=1)
    month_start_str = month_start.isoformat()
    
    # Get counts
    customers_count = await db.customers.count_documents({})
    suppliers_count = await db.suppliers.count_documents({})
    products_count = await db.products.count_documents({})
    warehouses_count = await db.warehouses.count_documents({"is_damaged": False})
    
    # Get sales stats
    total_sales_pipeline = [
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    total_sales_result = await db.sale_invoices.aggregate(total_sales_pipeline).to_list(1)
    total_sales = total_sales_result[0]["total"] if total_sales_result else 0
    
    # Month sales
    month_sales_pipeline = [
        {"$match": {"created_at": {"$gte": month_start_str}}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    month_sales_result = await db.sale_invoices.aggregate(month_sales_pipeline).to_list(1)
    month_sales = month_sales_result[0]["total"] if month_sales_result else 0
    
    # Get purchase stats
    total_purchases_pipeline = [
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    total_purchases_result = await db.purchase_invoices.aggregate(total_purchases_pipeline).to_list(1)
    total_purchases = total_purchases_result[0]["total"] if total_purchases_result else 0
    
    # Month purchases
    month_purchases_pipeline = [
        {"$match": {"created_at": {"$gte": month_start_str}}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    month_purchases_result = await db.purchase_invoices.aggregate(month_purchases_pipeline).to_list(1)
    month_purchases = month_purchases_result[0]["total"] if month_purchases_result else 0
    
    # Get expenses
    total_expenses_pipeline = [
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    total_expenses_result = await db.expenses.aggregate(total_expenses_pipeline).to_list(1)
    total_expenses = total_expenses_result[0]["total"] if total_expenses_result else 0
    
    # Low stock alerts count
    low_stock_count = await db.stock.count_documents({})  # Will be updated with proper query
    
    # Recent invoices
    recent_sales = await db.sale_invoices.find().sort("created_at", -1).limit(5).to_list(5)
    recent_purchases = await db.purchase_invoices.find().sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "counts": {
            "customers": customers_count,
            "suppliers": suppliers_count,
            "products": products_count,
            "warehouses": warehouses_count
        },
        "sales": {
            "total": total_sales,
            "month": month_sales
        },
        "purchases": {
            "total": total_purchases,
            "month": month_purchases
        },
        "expenses": {
            "total": total_expenses
        },
        "profit": {
            "total": total_sales - total_purchases - total_expenses,
            "month": month_sales - month_purchases
        },
        "recent_sales": serialize_doc(recent_sales),
        "recent_purchases": serialize_doc(recent_purchases)
    }

@api_router.get("/reports/sales")
async def get_sales_report(
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    sales_rep_id: Optional[str] = None,
    customer_id: Optional[str] = None
):
    query = {}
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    if sales_rep_id:
        query["sales_rep_id"] = sales_rep_id
    if customer_id:
        query["customer_id"] = customer_id
    
    invoices = await db.sale_invoices.find(query).sort("created_at", -1).to_list(1000)
    
    total = sum(inv["total"] for inv in invoices)
    discount = sum(inv.get("discount", 0) for inv in invoices)
    
    return {
        "invoices": serialize_doc(invoices),
        "summary": {
            "count": len(invoices),
            "total": total,
            "discount": discount,
            "net": total - discount
        }
    }

@api_router.get("/reports/purchases")
async def get_purchases_report(
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    supplier_id: Optional[str] = None
):
    query = {}
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    if supplier_id:
        query["supplier_id"] = supplier_id
    
    invoices = await db.purchase_invoices.find(query).sort("created_at", -1).to_list(1000)
    
    total = sum(inv["total"] for inv in invoices)
    
    return {
        "invoices": serialize_doc(invoices),
        "summary": {
            "count": len(invoices),
            "total": total
        }
    }

@api_router.get("/reports/expenses")
async def get_expenses_report(
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    category_id: Optional[str] = None
):
    query = {}
    if from_date:
        query["date"] = {"$gte": from_date}
    if to_date:
        if "date" in query:
            query["date"]["$lte"] = to_date
        else:
            query["date"] = {"$lte": to_date}
    if category_id:
        query["category_id"] = category_id
    
    expenses = await db.expenses.find(query).sort("date", -1).to_list(1000)
    
    # Group by category
    by_category = {}
    for exp in expenses:
        cat = exp.get("category_name", "غير مصنف")
        if cat not in by_category:
            by_category[cat] = 0
        by_category[cat] += exp["amount"]
    
    total = sum(exp["amount"] for exp in expenses)
    
    return {
        "expenses": serialize_doc(expenses),
        "by_category": by_category,
        "summary": {
            "count": len(expenses),
            "total": total
        }
    }

@api_router.get("/reports/sales-reps")
async def get_sales_reps_report(
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    query = {}
    if from_date:
        query["created_at"] = {"$gte": from_date}
    if to_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = to_date
        else:
            query["created_at"] = {"$lte": to_date}
    
    # Get all sales reps
    sales_reps = await db.sales_reps.find().to_list(1000)
    
    result = []
    for rep in sales_reps:
        rep_query = {**query, "sales_rep_id": rep["id"]}
        
        # Get sales
        sales = await db.sale_invoices.find(rep_query).to_list(1000)
        total_sales = sum(s["total"] for s in sales)
        
        # Get returns
        returns_query = {**query, "sales_rep_id": rep["id"]} if query else {"sales_rep_id": rep["id"]}
        returns = await db.returns.find(returns_query).to_list(1000)
        total_returns = sum(r["total"] for r in returns)
        
        result.append({
            "id": rep["id"],
            "name": rep["name"],
            "sales_count": len(sales),
            "total_sales": total_sales,
            "returns_count": len(returns),
            "total_returns": total_returns,
            "net_sales": total_sales - total_returns,
            "commission_rate": rep.get("commission_rate", 0),
            "commission_amount": (total_sales - total_returns) * rep.get("commission_rate", 0) / 100
        })
    
    return result

@api_router.get("/reports/inventory")
async def get_inventory_report(
    current_user: dict = Depends(get_current_user),
    warehouse_id: Optional[str] = None
):
    pipeline = [
        {"$lookup": {
            "from": "products",
            "localField": "product_id",
            "foreignField": "id",
            "as": "product"
        }},
        {"$unwind": "$product"},
        {"$lookup": {
            "from": "warehouses",
            "localField": "warehouse_id",
            "foreignField": "id",
            "as": "warehouse"
        }},
        {"$unwind": "$warehouse"},
        {"$project": {
            "_id": 0,
            "product_id": 1,
            "product_name": "$product.name",
            "product_barcode": "$product.barcode",
            "category": "$product.category",
            "unit": "$product.unit",
            "purchase_price": "$product.purchase_price",
            "sale_price": "$product.sale_price",
            "warehouse_id": 1,
            "warehouse_name": "$warehouse.name",
            "warehouse_code": "$warehouse.code",
            "is_damaged_warehouse": "$warehouse.is_damaged",
            "quantity": 1,
            "total_value": {"$multiply": ["$quantity", "$product.purchase_price"]}
        }}
    ]
    
    if warehouse_id:
        pipeline.insert(0, {"$match": {"warehouse_id": warehouse_id}})
    
    stock = await db.stock.aggregate(pipeline).to_list(1000)
    
    total_items = sum(s["quantity"] for s in stock)
    total_value = sum(s["total_value"] for s in stock)
    
    return {
        "stock": stock,
        "summary": {
            "total_items": total_items,
            "total_value": total_value,
            "products_count": len(set(s["product_id"] for s in stock))
        }
    }

@api_router.get("/reports/profit-loss")
async def get_profit_loss_report(
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    date_query = {}
    if from_date:
        date_query["$gte"] = from_date
    if to_date:
        date_query["$lte"] = to_date
    
    # Sales
    sales_query = {"created_at": date_query} if date_query else {}
    sales_pipeline = [
        {"$match": sales_query} if sales_query else {"$match": {}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    sales_result = await db.sale_invoices.aggregate(sales_pipeline).to_list(1)
    total_sales = sales_result[0]["total"] if sales_result else 0
    
    # Purchases (Cost of Goods Sold)
    purchases_pipeline = [
        {"$match": sales_query} if sales_query else {"$match": {}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    purchases_result = await db.purchase_invoices.aggregate(purchases_pipeline).to_list(1)
    total_purchases = purchases_result[0]["total"] if purchases_result else 0
    
    # Expenses
    expense_query = {"date": date_query} if date_query else {}
    expenses_pipeline = [
        {"$match": expense_query} if expense_query else {"$match": {}},
        {"$group": {"_id": "$category_name", "total": {"$sum": "$amount"}}}
    ]
    expenses_result = await db.expenses.aggregate(expenses_pipeline).to_list(100)
    expenses_by_category = {e["_id"]: e["total"] for e in expenses_result}
    total_expenses = sum(expenses_by_category.values())
    
    # Returns
    returns_pipeline = [
        {"$match": sales_query} if sales_query else {"$match": {}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    returns_result = await db.returns.aggregate(returns_pipeline).to_list(1)
    total_returns = returns_result[0]["total"] if returns_result else 0
    
    gross_profit = total_sales - total_purchases - total_returns
    net_profit = gross_profit - total_expenses
    
    return {
        "revenue": {
            "sales": total_sales,
            "returns": total_returns,
            "net_sales": total_sales - total_returns
        },
        "costs": {
            "purchases": total_purchases,
            "gross_profit": gross_profit
        },
        "expenses": {
            "by_category": expenses_by_category,
            "total": total_expenses
        },
        "net_profit": net_profit,
        "profit_margin": (net_profit / total_sales * 100) if total_sales > 0 else 0
    }

# ============== Export Routes ==============

@api_router.get("/export/{entity}")
async def export_data(
    entity: str,
    current_user: dict = Depends(get_current_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    """Export data to JSON format for Excel conversion"""
    collection_map = {
        "customers": db.customers,
        "suppliers": db.suppliers,
        "employees": db.employees,
        "sales-reps": db.sales_reps,
        "products": db.products,
        "warehouses": db.warehouses,
        "sale-invoices": db.sale_invoices,
        "purchase-invoices": db.purchase_invoices,
        "expenses": db.expenses,
        "vouchers": db.vouchers,
        "returns": db.returns,
        "stock": db.stock
    }
    
    if entity not in collection_map:
        raise HTTPException(status_code=400, detail="نوع البيانات غير صالح")
    
    query = {}
    date_field = "created_at" if entity not in ["expenses", "vouchers"] else "date"
    
    if from_date:
        query[date_field] = {"$gte": from_date}
    if to_date:
        if date_field in query:
            query[date_field]["$lte"] = to_date
        else:
            query[date_field] = {"$lte": to_date}
    
    data = await collection_map[entity].find(query).to_list(10000)
    
    await log_activity(current_user["id"], current_user["username"], "تصدير بيانات", f"تم تصدير: {entity}", entity, None)
    
    return serialize_doc(data)

@api_router.get("/export-all")
async def export_all_data(admin: dict = Depends(require_admin)):
    """Export all data for backup"""
    data = {
        "customers": serialize_doc(await db.customers.find().to_list(10000)),
        "suppliers": serialize_doc(await db.suppliers.find().to_list(10000)),
        "employees": serialize_doc(await db.employees.find().to_list(10000)),
        "sales_reps": serialize_doc(await db.sales_reps.find().to_list(10000)),
        "products": serialize_doc(await db.products.find().to_list(10000)),
        "warehouses": serialize_doc(await db.warehouses.find().to_list(10000)),
        "stock": serialize_doc(await db.stock.find().to_list(10000)),
        "sale_invoices": serialize_doc(await db.sale_invoices.find().to_list(10000)),
        "purchase_invoices": serialize_doc(await db.purchase_invoices.find().to_list(10000)),
        "expense_categories": serialize_doc(await db.expense_categories.find().to_list(10000)),
        "expenses": serialize_doc(await db.expenses.find().to_list(10000)),
        "vouchers": serialize_doc(await db.vouchers.find().to_list(10000)),
        "returns": serialize_doc(await db.returns.find().to_list(10000)),
        "export_date": datetime.now(timezone.utc).isoformat()
    }
    
    await log_activity(admin["id"], admin["username"], "نسخ احتياطي", "تم تصدير جميع البيانات", None, None)
    
    return data

@api_router.post("/import-all")
async def import_all_data(data: Dict[str, Any], admin: dict = Depends(require_admin)):
    """Import all data from backup"""
    collections = {
        "customers": db.customers,
        "suppliers": db.suppliers,
        "employees": db.employees,
        "sales_reps": db.sales_reps,
        "products": db.products,
        "warehouses": db.warehouses,
        "stock": db.stock,
        "sale_invoices": db.sale_invoices,
        "purchase_invoices": db.purchase_invoices,
        "expense_categories": db.expense_categories,
        "expenses": db.expenses,
        "vouchers": db.vouchers,
        "returns": db.returns
    }
    
    imported = {}
    for key, collection in collections.items():
        if key in data and data[key]:
            # Clear existing data
            await collection.delete_many({})
            # Insert new data
            if isinstance(data[key], list) and len(data[key]) > 0:
                await collection.insert_many(data[key])
            imported[key] = len(data[key]) if isinstance(data[key], list) else 0
    
    await log_activity(admin["id"], admin["username"], "استيراد بيانات", f"تم استيراد البيانات: {imported}", None, None)
    
    return {"message": "تم استيراد البيانات بنجاح", "imported": imported}

# ============== Backup Routes ==============

@api_router.post("/backup")
async def create_backup(admin: dict = Depends(require_admin)):
    """Create a backup record"""
    backup_data = await export_all_data(admin)
    
    backup_doc = {
        "id": str(uuid.uuid4()),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin["id"],
        "data_summary": {
            "customers": len(backup_data.get("customers", [])),
            "suppliers": len(backup_data.get("suppliers", [])),
            "products": len(backup_data.get("products", [])),
            "sale_invoices": len(backup_data.get("sale_invoices", [])),
            "purchase_invoices": len(backup_data.get("purchase_invoices", []))
        }
    }
    
    await db.backups.insert_one(backup_doc)
    
    return {
        "message": "تم إنشاء النسخة الاحتياطية بنجاح",
        "backup_id": backup_doc["id"],
        "backup_data": backup_data
    }

@api_router.get("/backups")
async def get_backups(admin: dict = Depends(require_admin)):
    """Get list of backups"""
    backups = await db.backups.find().sort("created_at", -1).to_list(100)
    return serialize_doc(backups)

# ============== Settings Routes ==============

@api_router.get("/settings")
async def get_settings(current_user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({"id": "global"})
    if not settings:
        settings = {
            "id": "global",
            "company_name": "MOIN INTERNATIONAL TRADE",
            "company_logo": "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png",
            "currency": "USD",
            "currency_symbol": "$",
            "low_stock_alert_threshold": 10,
            "auto_backup_enabled": True,
            "backup_frequency": "daily"
        }
        await db.settings.insert_one(settings)
    return serialize_doc(settings)

@api_router.put("/settings")
async def update_settings(settings: Dict[str, Any], admin: dict = Depends(require_admin)):
    settings["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.settings.update_one({"id": "global"}, {"$set": settings}, upsert=True)
    await log_activity(admin["id"], admin["username"], "تحديث الإعدادات", "تم تحديث إعدادات النظام", None, None)
    return {"message": "تم تحديث الإعدادات بنجاح"}

# ============== Initialize Admin User ==============

@api_router.post("/init")
async def initialize_system():
    """Initialize the system with default admin user"""
    admin = await db.users.find_one({"role": "admin"})
    if admin:
        return {"message": "النظام مهيأ مسبقاً", "admin_exists": True}
    
    admin_user = {
        "id": str(uuid.uuid4()),
        "username": "admin",
        "password": hash_password("admin123"),
        "full_name": "مدير النظام",
        "role": "admin",
        "permissions": {
            "customers": True,
            "suppliers": True,
            "employees": True,
            "sales_reps": True,
            "products": True,
            "warehouses": True,
            "sale_invoices": True,
            "purchase_invoices": True,
            "expenses": True,
            "vouchers": True,
            "returns": True,
            "reports": True,
            "users": True,
            "settings": True,
            "backup": True,
            "activity_logs": True
        },
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(admin_user)
    
    # Create default damaged warehouse
    damaged_warehouse = {
        "id": str(uuid.uuid4()),
        "name": "مستودع المواد التالفة",
        "code": "DMG",
        "location": "مخزن التالف",
        "is_damaged": True,
        "notes": "مستودع خاص بالمواد التالفة",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.warehouses.insert_one(damaged_warehouse)
    
    # Create default settings
    default_settings = {
        "id": "global",
        "company_name": "MOIN INTERNATIONAL TRADE",
        "company_logo": "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png",
        "currency": "USD",
        "currency_symbol": "$",
        "low_stock_alert_threshold": 10,
        "auto_backup_enabled": True,
        "backup_frequency": "daily",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.settings.insert_one(default_settings)
    
    return {
        "message": "تم تهيئة النظام بنجاح",
        "admin_username": "admin",
        "admin_password": "admin123"
    }

# ============== Health Check ==============

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
