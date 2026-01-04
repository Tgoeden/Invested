from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Header, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum
import base64
import shutil

ROOT_DIR = Path(__file__).parent
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET_KEY', 'default_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Master Admin Config
MASTER_ADMIN_USERNAME = os.environ.get('MASTER_ADMIN_USERNAME', 'InVested')
MASTER_ADMIN_PIN = os.environ.get('MASTER_ADMIN_PIN', '9988')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# Stripe Integration
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')

# ============== ENUMS ==============
class SubscriptionStatus(str, Enum):
    ACTIVE = "active"
    GRACE = "grace"
    SUSPENDED = "suspended"
    PENDING = "pending"

class CustomerTemperature(str, Enum):
    COLD = "cold"
    WARM = "warm"
    HOT = "hot"

# ============== MODELS ==============
class SalespersonCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str
    dealership: Optional[str] = ""
    title: Optional[str] = "Sales Professional"

class SalespersonLogin(BaseModel):
    email: EmailStr
    password: str

class SalespersonResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    phone: str
    dealership: str
    title: str
    subscription_status: str
    subscription_end_date: Optional[str] = None
    created_at: str
    app_name: str
    pin: str

class CardDesign(BaseModel):
    background_color: str = "#050505"
    accent_color: str = "#8b5cf6"        # Purple - premium default
    secondary_accent: str = "#ef4444"     # Red - premium default
    text_color: str = "#ffffff"
    secondary_text_color: str = "#d4d4d8"
    border_style: str = "solid"
    border_texture: str = "carbon_fiber"  # Premium default
    border_thickness: int = 2
    border_radius: int = 16
    header_font: str = "Chivo"
    body_font: str = "Manrope"
    logo_url: Optional[str] = ""
    profile_photo_url: Optional[str] = ""
    background_image_url: Optional[str] = ""

class ContactInfo(BaseModel):
    phone: str = ""
    phone2: Optional[str] = ""
    email: str = ""
    website: Optional[str] = ""
    facebook: Optional[str] = ""
    instagram: Optional[str] = ""
    linkedin: Optional[str] = ""
    twitter: Optional[str] = ""

class CustomButton(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    label: str
    action_type: str  # call, text, email, link
    action_value: str
    icon: Optional[str] = "link"

class CardConfig(BaseModel):
    design: CardDesign = Field(default_factory=CardDesign)
    contact: ContactInfo = Field(default_factory=ContactInfo)
    custom_buttons: List[CustomButton] = []
    purpose_statement: str = """I built this app so you don't feel rushed or pressured.

This gives you a place to move forward at your own pace — without constant calls, texts, or trips back in just to 'check in.'

As you move along, the app quietly keeps me updated so when we do talk, we're always on the same page.

I'm here to help you make the right decision when you're ready — not sell you something before you are."""
    purpose_button_text: str = "Why This App Exists"

class JourneyQuestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    type: str  # text, select, multi-select, number, file
    options: Optional[List[str]] = []
    required: bool = True

class JourneyStage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    order: int
    questions: List[JourneyQuestion] = []

class JourneyConfig(BaseModel):
    name: str = "Journey to the Sale"
    stages: List[JourneyStage] = []

class SalesGoals(BaseModel):
    yearly_goal: int = 120
    monthly_tracking_only: bool = False
    days_off: List[str] = []

class DailyActivity(BaseModel):
    date: str
    lot_ups: int = 0
    phone_ups: int = 0
    internet_leads: int = 0
    referrals: int = 0
    repeat_customers: int = 0
    be_backs: int = 0
    opportunities: int = 0
    write_ups: int = 0
    sales: int = 0

class CustomerCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = ""

class CustomerResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: Optional[str] = ""
    phone: Optional[str] = ""
    salesperson_id: str
    journey_stage: int
    journey_answers: Dict[str, Any]
    temperature: str
    is_top_client: bool
    last_activity: str
    created_at: str

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    salesperson_id: str
    session_id: str
    amount: float
    currency: str
    payment_type: str  # setup, subscription
    status: str  # pending, paid, failed, expired
    created_at: str
    updated_at: str

# ============== AUTH HELPERS ==============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(data: dict) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode = data.copy()
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_salesperson(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    salesperson = await db.salespersons.find_one({"id": payload.get("sub")}, {"_id": 0})
    if not salesperson:
        raise HTTPException(status_code=404, detail="Salesperson not found")
    return salesperson

async def check_subscription_status(salesperson: dict) -> bool:
    """Check if salesperson has active subscription"""
    status = salesperson.get("subscription_status", "pending")
    if status == SubscriptionStatus.ACTIVE:
        return True
    if status == SubscriptionStatus.GRACE:
        grace_end = salesperson.get("grace_period_end")
        if grace_end:
            grace_end_dt = datetime.fromisoformat(grace_end)
            if datetime.now(timezone.utc) < grace_end_dt:
                return True
        # Grace period expired, suspend
        await db.salespersons.update_one(
            {"id": salesperson["id"]},
            {"$set": {"subscription_status": SubscriptionStatus.SUSPENDED}}
        )
    return False

# ============== DEFAULT JOURNEY ==============
def get_default_journey() -> JourneyConfig:
    return JourneyConfig(
        name="Journey to the Sale",
        stages=[
            JourneyStage(
                name="Interest & Timing",
                order=0,
                questions=[
                    JourneyQuestion(question="When are you looking to make a purchase?", type="select", options=["ASAP", "Within 30 days", "1-3 months", "Just browsing"]),
                    JourneyQuestion(question="What sparked your interest today?", type="text")
                ]
            ),
            JourneyStage(
                name="Needs & Fit",
                order=1,
                questions=[
                    JourneyQuestion(question="How many people will be in the vehicle regularly?", type="select", options=["1-2", "3-4", "5+", "Varies"]),
                    JourneyQuestion(question="What type of vehicle are you interested in?", type="select", options=["Sedan", "SUV", "Truck", "Sports Car", "Minivan", "Electric/Hybrid"]),
                    JourneyQuestion(question="What will be the primary use?", type="select", options=["Daily commute", "Family transportation", "Work/Business", "Weekend/Recreation"])
                ]
            ),
            JourneyStage(
                name="Budget & Payment",
                order=2,
                questions=[
                    JourneyQuestion(question="What monthly payment are you comfortable with?", type="select", options=["Under $300", "$300-$500", "$500-$700", "$700-$1000", "$1000+"]),
                    JourneyQuestion(question="Are you planning to pay cash or finance?", type="select", options=["Cash", "Finance", "Lease", "Not sure yet"]),
                    JourneyQuestion(question="How much are you considering for a down payment?", type="select", options=["$0", "$1,000-$3,000", "$3,000-$5,000", "$5,000-$10,000", "$10,000+"])
                ]
            ),
            JourneyStage(
                name="Trade-In",
                order=3,
                questions=[
                    JourneyQuestion(question="Do you have a vehicle to trade?", type="select", options=["Yes", "No"]),
                    JourneyQuestion(question="Year of your trade-in?", type="text", required=False),
                    JourneyQuestion(question="Make and Model?", type="text", required=False),
                    JourneyQuestion(question="Current condition?", type="select", options=["Excellent", "Good", "Fair", "Poor"], required=False),
                    JourneyQuestion(question="Current payoff amount (if any)?", type="text", required=False)
                ]
            ),
            JourneyStage(
                name="Credit & Readiness",
                order=4,
                questions=[
                    JourneyQuestion(question="What's your estimated credit range?", type="select", options=["Under 550", "550-599", "600-659", "660+"]),
                    JourneyQuestion(question="Upload recent paycheck stub (if credit under 660)", type="file", required=False),
                    JourneyQuestion(question="Upload proof of address (if credit under 660)", type="file", required=False)
                ]
            ),
            JourneyStage(
                name="Vehicle Selection",
                order=5,
                questions=[
                    JourneyQuestion(question="Have you found a specific vehicle you're interested in?", type="select", options=["Yes", "Still looking", "Need recommendations"]),
                    JourneyQuestion(question="Stock number or vehicle details (if applicable)?", type="text", required=False),
                    JourneyQuestion(question="Any must-have features?", type="text", required=False)
                ]
            )
        ]
    )

# ============== ROUTES: AUTH ==============
@api_router.post("/auth/register")
async def register_salesperson(data: SalespersonCreate):
    # Case-insensitive email check
    email_lower = data.email.lower()
    existing = await db.salespersons.find_one(
        {"email": {"$regex": f"^{email_lower}$", "$options": "i"}}
    )
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    salesperson_id = str(uuid.uuid4())
    default_journey = get_default_journey()
    
    salesperson = {
        "id": salesperson_id,
        "email": email_lower,  # Store as lowercase
        "password_hash": hash_password(data.password),
        "name": data.name,
        "phone": data.phone,
        "dealership": data.dealership or "",
        "title": data.title or "Sales Professional",
        "subscription_status": SubscriptionStatus.PENDING,
        "subscription_end_date": None,
        "setup_fee_paid": False,
        "grace_period_end": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "app_name": f"{data.name}'s Auto Sales",
        "pin": "1234",
        "card_config": CardConfig().model_dump(),
        "journey_config": default_journey.model_dump(),
        "sales_goals": SalesGoals().model_dump(),
        "daily_activities": [],
        "onboarding_complete": False  # Track onboarding status
    }
    
    await db.salespersons.insert_one(salesperson)
    token = create_token({"sub": salesperson_id, "email": email_lower})
    
    return {
        "token": token,
        "salesperson": {
            "id": salesperson_id,
            "email": data.email,
            "name": data.name,
            "phone": data.phone,
            "dealership": data.dealership or "",
            "title": data.title or "Sales Professional",
            "subscription_status": SubscriptionStatus.PENDING,
            "app_name": salesperson["app_name"],
            "pin": salesperson["pin"],
            "onboarding_complete": False
        }
    }

@api_router.post("/auth/login")
async def login_salesperson(data: SalespersonLogin):
    # Case-insensitive email lookup
    email_lower = data.email.lower()
    salesperson = await db.salespersons.find_one(
        {"email": {"$regex": f"^{email_lower}$", "$options": "i"}}, 
        {"_id": 0}
    )
    if not salesperson:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(data.password, salesperson["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"sub": salesperson["id"], "email": salesperson["email"]})
    
    return {
        "token": token,
        "salesperson": {
            "id": salesperson["id"],
            "email": salesperson["email"],
            "name": salesperson["name"],
            "phone": salesperson["phone"],
            "dealership": salesperson.get("dealership", ""),
            "title": salesperson.get("title", "Sales Professional"),
            "subscription_status": salesperson.get("subscription_status", "pending"),
            "app_name": salesperson.get("app_name", ""),
            "pin": salesperson.get("pin", "1234"),
            "onboarding_complete": salesperson.get("onboarding_complete", False)
        }
    }

@api_router.get("/auth/me")
async def get_me(salesperson: dict = Depends(get_current_salesperson)):
    return {
        "id": salesperson["id"],
        "email": salesperson["email"],
        "name": salesperson["name"],
        "phone": salesperson["phone"],
        "dealership": salesperson.get("dealership", ""),
        "title": salesperson.get("title", ""),
        "subscription_status": salesperson.get("subscription_status", "pending"),
        "subscription_end_date": salesperson.get("subscription_end_date"),
        "setup_fee_paid": salesperson.get("setup_fee_paid", False),
        "app_name": salesperson.get("app_name", ""),
        "pin": salesperson.get("pin", "1234"),
        "card_config": salesperson.get("card_config", {}),
        "journey_config": salesperson.get("journey_config", {}),
        "sales_goals": salesperson.get("sales_goals", {}),
        "onboarding_complete": salesperson.get("onboarding_complete", False)
    }

@api_router.post("/auth/complete-onboarding")
async def complete_onboarding(salesperson: dict = Depends(get_current_salesperson)):
    """Mark onboarding as complete"""
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"onboarding_complete": True}}
    )
    return {"success": True}

# ============== ROUTES: MASTER ADMIN ==============
class AdminLogin(BaseModel):
    username: str
    pin: str

@api_router.post("/admin/login")
async def admin_login(data: AdminLogin):
    if data.username != MASTER_ADMIN_USERNAME or data.pin != MASTER_ADMIN_PIN:
        raise HTTPException(status_code=401, detail="Invalid admin credentials")
    
    token = create_token({"sub": "master_admin", "role": "admin"})
    return {"token": token, "role": "admin"}

@api_router.get("/admin/salespersons")
async def get_all_salespersons(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    salespersons = await db.salespersons.find(
        {},
        {"_id": 0, "id": 1, "name": 1, "email": 1, "subscription_status": 1, "subscription_end_date": 1, "created_at": 1, "is_demo": 1}
    ).to_list(1000)
    
    return salespersons

class AdminCreateDemo(BaseModel):
    name: str
    email: str
    phone: str
    dealership: Optional[str] = ""
    title: Optional[str] = "Sales Professional"

@api_router.post("/admin/create-demo")
async def admin_create_demo_salesperson(data: AdminCreateDemo, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Admin creates a demo salesperson account for demonstration purposes"""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    existing = await db.salespersons.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    salesperson_id = str(uuid.uuid4())
    default_journey = get_default_journey()
    
    # Demo accounts are fully active and shareable
    salesperson = {
        "id": salesperson_id,
        "email": data.email,
        "password_hash": hash_password("demo123"),  # Default password for demos
        "name": data.name,
        "phone": data.phone,
        "dealership": data.dealership or "",
        "title": data.title or "Sales Professional",
        "subscription_status": SubscriptionStatus.ACTIVE,
        "subscription_end_date": (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(),
        "setup_fee_paid": True,
        "grace_period_end": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "app_name": f"{data.name}'s Auto Sales",
        "pin": "1234",
        "card_config": CardConfig().model_dump(),
        "journey_config": default_journey.model_dump(),
        "sales_goals": SalesGoals().model_dump(),
        "is_demo": True  # Mark as demo account
    }
    
    await db.salespersons.insert_one(salesperson)
    
    return {
        "success": True,
        "salesperson_id": salesperson_id,
        "email": data.email,
        "password": "demo123",
        "message": "Demo account created"
    }

@api_router.delete("/admin/salespersons/{salesperson_id}")
async def admin_delete_salesperson(salesperson_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Admin deletes a salesperson and all their data"""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Delete salesperson
    result = await db.salespersons.delete_one({"id": salesperson_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Salesperson not found")
    
    # Delete associated data
    await db.customers.delete_many({"salesperson_id": salesperson_id})
    await db.daily_activities.delete_many({"salesperson_id": salesperson_id})
    await db.payment_transactions.delete_many({"salesperson_id": salesperson_id})
    
    return {"success": True, "message": "Salesperson and all associated data deleted"}

# ============== ROUTES: STRIPE PAYMENTS ==============
@api_router.post("/payments/checkout/setup")
async def create_setup_checkout(request: Request, salesperson: dict = Depends(get_current_salesperson)):
    """Create checkout session for $99 setup fee"""
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    # Get frontend URL from headers or use default
    origin = request.headers.get("origin", host_url)
    success_url = f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/dashboard/billing"
    
    checkout_request = CheckoutSessionRequest(
        amount=99.00,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "salesperson_id": salesperson["id"],
            "payment_type": "setup"
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    transaction = {
        "id": str(uuid.uuid4()),
        "salesperson_id": salesperson["id"],
        "session_id": session.session_id,
        "amount": 99.00,
        "currency": "usd",
        "payment_type": "setup",
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.post("/payments/checkout/subscription")
async def create_subscription_checkout(request: Request, salesperson: dict = Depends(get_current_salesperson)):
    """Create checkout session for $37/month subscription"""
    if not salesperson.get("setup_fee_paid"):
        raise HTTPException(status_code=400, detail="Setup fee must be paid first")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    origin = request.headers.get("origin", host_url)
    success_url = f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/dashboard/billing"
    
    checkout_request = CheckoutSessionRequest(
        amount=37.00,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "salesperson_id": salesperson["id"],
            "payment_type": "subscription"
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    transaction = {
        "id": str(uuid.uuid4()),
        "salesperson_id": salesperson["id"],
        "session_id": session.session_id,
        "amount": 37.00,
        "currency": "usd",
        "payment_type": "subscription",
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    """Check payment status and update records"""
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        status = await stripe_checkout.get_checkout_status(session_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    # Find and update transaction
    transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    
    if transaction and status.payment_status == "paid" and transaction["status"] != "paid":
        # Update transaction
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        # Update salesperson subscription
        salesperson_id = transaction["salesperson_id"]
        payment_type = transaction["payment_type"]
        
        if payment_type == "setup":
            # First month free after setup
            subscription_end = datetime.now(timezone.utc) + timedelta(days=30)
            await db.salespersons.update_one(
                {"id": salesperson_id},
                {"$set": {
                    "setup_fee_paid": True,
                    "subscription_status": SubscriptionStatus.ACTIVE,
                    "subscription_end_date": subscription_end.isoformat()
                }}
            )
        elif payment_type == "subscription":
            subscription_end = datetime.now(timezone.utc) + timedelta(days=30)
            await db.salespersons.update_one(
                {"id": salesperson_id},
                {"$set": {
                    "subscription_status": SubscriptionStatus.ACTIVE,
                    "subscription_end_date": subscription_end.isoformat(),
                    "grace_period_end": None
                }}
            )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhooks"""
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
        
        return {"received": True}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        return {"received": True}

@api_router.get("/payments/history")
async def get_payment_history(salesperson: dict = Depends(get_current_salesperson)):
    """Get payment history for salesperson"""
    transactions = await db.payment_transactions.find(
        {"salesperson_id": salesperson["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return transactions

# ============== ROUTES: CARD CONFIG ==============
@api_router.get("/card/config/{salesperson_id}")
async def get_card_config(salesperson_id: str, preview: Optional[str] = None):
    """Public endpoint - get card config for viewing
    
    Args:
        preview: If 'true', allows owner to preview their own card even if not subscribed
    """
    salesperson = await db.salespersons.find_one({"id": salesperson_id}, {"_id": 0})
    if not salesperson:
        raise HTTPException(status_code=404, detail="Salesperson not found")
    
    # Check subscription status
    status = salesperson.get("subscription_status", "pending")
    is_preview_mode = preview == "true"
    
    if status == SubscriptionStatus.SUSPENDED:
        return {
            "suspended": True,
            "phone": salesperson.get("phone", ""),
            "name": salesperson.get("name", "")
        }
    
    # If not active/subscribed and not in preview mode, block public access
    if status not in [SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE] and not is_preview_mode:
        return {
            "not_subscribed": True,
            "name": salesperson.get("name", ""),
            "message": "This card is not yet active. The owner needs to complete their subscription."
        }
    
    return {
        "suspended": False,
        "not_subscribed": False,
        "is_preview": is_preview_mode and status not in [SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE],
        "id": salesperson["id"],
        "name": salesperson["name"],
        "title": salesperson.get("title", ""),
        "dealership": salesperson.get("dealership", ""),
        "app_name": salesperson.get("app_name", ""),
        "card_config": salesperson.get("card_config", {}),
        "journey_config": salesperson.get("journey_config", {}),
        "pin": salesperson.get("pin", "1234")
    }

@api_router.put("/card/config")
async def update_card_config(config: CardConfig, salesperson: dict = Depends(get_current_salesperson)):
    """Update card configuration"""
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"card_config": config.model_dump()}}
    )
    return {"success": True}

class AppNameUpdate(BaseModel):
    app_name: str

@api_router.put("/card/app-name")
async def update_app_name(data: AppNameUpdate, salesperson: dict = Depends(get_current_salesperson)):
    """Update app name"""
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"app_name": data.app_name}}
    )
    return {"success": True}

class PinUpdate(BaseModel):
    pin: str

@api_router.put("/card/pin")
async def update_pin(data: PinUpdate, salesperson: dict = Depends(get_current_salesperson)):
    """Update dashboard PIN"""
    if len(data.pin) != 4 or not data.pin.isdigit():
        raise HTTPException(status_code=400, detail="PIN must be 4 digits")
    
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"pin": data.pin}}
    )
    return {"success": True}

# ============== ROUTES: FILE UPLOAD ==============
ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

@api_router.post("/upload/image")
async def upload_image(
    request: Request,
    file: UploadFile = File(...),
    image_type: str = "logo",  # logo or profile
    salesperson: dict = Depends(get_current_salesperson)
):
    """Upload an image file (logo or profile photo)"""
    # Validate file type
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: JPEG, PNG, WebP, GIF")
    
    # Read file content
    content = await file.read()
    
    # Validate file size
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Maximum size: 5MB")
    
    # Generate unique filename
    file_ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
    filename = f"{salesperson['id']}_{image_type}_{uuid.uuid4().hex[:8]}.{file_ext}"
    
    # Save file
    file_path = UPLOADS_DIR / filename
    with open(file_path, 'wb') as f:
        f.write(content)
    
    # Generate URL
    host_url = str(request.base_url).rstrip('/')
    image_url = f"{host_url}/api/uploads/{filename}"
    
    # Update salesperson's card config
    field_name = "logo_url" if image_type == "logo" else "profile_photo_url"
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {f"card_config.design.{field_name}": image_url}}
    )
    
    return {"success": True, "url": image_url, "filename": filename}

@api_router.get("/uploads/{filename}")
async def get_uploaded_file(filename: str):
    """Serve uploaded files"""
    file_path = UPLOADS_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Determine content type
    ext = filename.split('.')[-1].lower()
    content_types = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'webp': 'image/webp',
        'gif': 'image/gif'
    }
    content_type = content_types.get(ext, 'application/octet-stream')
    
    return FileResponse(file_path, media_type=content_type)

@api_router.delete("/upload/image/{image_type}")
async def delete_image(image_type: str, salesperson: dict = Depends(get_current_salesperson)):
    """Delete an uploaded image"""
    field_name = "logo_url" if image_type == "logo" else "profile_photo_url"
    
    # Get current URL
    current_config = salesperson.get("card_config", {}).get("design", {})
    current_url = current_config.get(field_name, "")
    
    # Delete file if it's a local upload
    if current_url and "/api/uploads/" in current_url:
        filename = current_url.split("/")[-1]
        file_path = UPLOADS_DIR / filename
        if file_path.exists():
            file_path.unlink()
    
    # Clear the URL in config
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {f"card_config.design.{field_name}": ""}}
    )
    
    return {"success": True}

# ============== ROUTES: JOURNEY CONFIG ==============
@api_router.put("/journey/config")
async def update_journey_config(config: JourneyConfig, salesperson: dict = Depends(get_current_salesperson)):
    """Update journey configuration"""
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"journey_config": config.model_dump()}}
    )
    return {"success": True}

# ============== ROUTES: CUSTOMERS ==============
@api_router.post("/customers/register/{salesperson_id}")
async def register_customer(salesperson_id: str, data: CustomerCreate):
    """Customer self-registration to start journey"""
    salesperson = await db.salespersons.find_one({"id": salesperson_id}, {"_id": 0})
    if not salesperson:
        raise HTTPException(status_code=404, detail="Salesperson not found")
    
    # Check subscription - must be active or grace period to allow customer registration
    status = salesperson.get("subscription_status", "pending")
    if status == SubscriptionStatus.SUSPENDED:
        raise HTTPException(status_code=403, detail="Service temporarily unavailable")
    if status not in [SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]:
        raise HTTPException(status_code=403, detail="Subscription required to accept customers")
    
    customer_id = str(uuid.uuid4())
    customer = {
        "id": customer_id,
        "name": data.name,
        "email": data.email or "",
        "phone": data.phone or "",
        "salesperson_id": salesperson_id,
        "journey_stage": 0,
        "journey_answers": {},
        "temperature": CustomerTemperature.COLD,
        "is_top_client": False,
        "last_activity": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.customers.insert_one(customer)
    
    return {
        "id": customer_id,
        "name": data.name,
        "journey_stage": 0
    }

@api_router.get("/customers")
async def get_customers(salesperson: dict = Depends(get_current_salesperson)):
    """Get all customers for salesperson"""
    customers = await db.customers.find(
        {"salesperson_id": salesperson["id"]},
        {"_id": 0}
    ).sort("last_activity", -1).to_list(1000)
    
    return customers

@api_router.get("/customers/{customer_id}")
async def get_customer(customer_id: str):
    """Get single customer"""
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

class JourneyUpdate(BaseModel):
    stage: int
    answers: Dict[str, Any]

@api_router.put("/customers/{customer_id}/journey")
async def update_customer_journey(customer_id: str, data: JourneyUpdate):
    """Update customer journey progress"""
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Calculate temperature based on progress
    total_stages = 6
    progress = (data.stage + 1) / total_stages
    if progress >= 0.7:
        temperature = CustomerTemperature.HOT
    elif progress >= 0.4:
        temperature = CustomerTemperature.WARM
    else:
        temperature = CustomerTemperature.COLD
    
    # Merge answers
    existing_answers = customer.get("journey_answers", {})
    existing_answers.update(data.answers)
    
    await db.customers.update_one(
        {"id": customer_id},
        {"$set": {
            "journey_stage": data.stage,
            "journey_answers": existing_answers,
            "temperature": temperature,
            "last_activity": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"success": True, "temperature": temperature}

class TopClientUpdate(BaseModel):
    is_top: bool

@api_router.put("/customers/{customer_id}/top-client")
async def toggle_top_client(customer_id: str, data: TopClientUpdate, salesperson: dict = Depends(get_current_salesperson)):
    """Toggle top client status"""
    # Check current top clients count
    if data.is_top:
        top_count = await db.customers.count_documents({
            "salesperson_id": salesperson["id"],
            "is_top_client": True
        })
        if top_count >= 6:
            raise HTTPException(status_code=400, detail="Maximum 6 top clients allowed")
    
    await db.customers.update_one(
        {"id": customer_id, "salesperson_id": salesperson["id"]},
        {"$set": {"is_top_client": data.is_top}}
    )
    return {"success": True}

@api_router.delete("/customers/{customer_id}")
async def remove_customer(customer_id: str, salesperson: dict = Depends(get_current_salesperson)):
    """Remove customer from tracking (analytics only)"""
    await db.customers.delete_one({
        "id": customer_id,
        "salesperson_id": salesperson["id"]
    })
    return {"success": True}

# ============== ROUTES: SALES TRACKER ==============
@api_router.get("/sales/goals")
async def get_sales_goals(salesperson: dict = Depends(get_current_salesperson)):
    """Get sales goals"""
    return salesperson.get("sales_goals", SalesGoals().model_dump())

@api_router.put("/sales/goals")
async def update_sales_goals(goals: SalesGoals, salesperson: dict = Depends(get_current_salesperson)):
    """Update sales goals"""
    await db.salespersons.update_one(
        {"id": salesperson["id"]},
        {"$set": {"sales_goals": goals.model_dump()}}
    )
    return {"success": True}

@api_router.get("/sales/activities")
async def get_activities(salesperson: dict = Depends(get_current_salesperson)):
    """Get daily activities"""
    activities = await db.daily_activities.find(
        {"salesperson_id": salesperson["id"]},
        {"_id": 0}
    ).sort("date", -1).to_list(365)
    return activities

@api_router.post("/sales/activities")
async def log_activity(activity: DailyActivity, salesperson: dict = Depends(get_current_salesperson)):
    """Log daily activity"""
    # Check if activity for this date exists
    existing = await db.daily_activities.find_one({
        "salesperson_id": salesperson["id"],
        "date": activity.date
    })
    
    activity_doc = {
        "salesperson_id": salesperson["id"],
        **activity.model_dump()
    }
    
    if existing:
        await db.daily_activities.update_one(
            {"salesperson_id": salesperson["id"], "date": activity.date},
            {"$set": activity_doc}
        )
    else:
        await db.daily_activities.insert_one(activity_doc)
    
    return {"success": True}

@api_router.get("/sales/stats")
async def get_sales_stats(salesperson: dict = Depends(get_current_salesperson)):
    """Get aggregated sales statistics"""
    activities = await db.daily_activities.find(
        {"salesperson_id": salesperson["id"]},
        {"_id": 0}
    ).to_list(365)
    
    goals = salesperson.get("sales_goals", {})
    yearly_goal = goals.get("yearly_goal", 120)
    
    # Calculate totals
    totals = {
        "lot_ups": 0, "phone_ups": 0, "internet_leads": 0,
        "referrals": 0, "repeat_customers": 0, "be_backs": 0,
        "opportunities": 0, "write_ups": 0, "sales": 0
    }
    
    for a in activities:
        for key in totals:
            totals[key] += a.get(key, 0)
    
    # Calculate ratios
    write_up_ratio = (totals["write_ups"] / totals["opportunities"] * 100) if totals["opportunities"] > 0 else 0
    close_ratio = (totals["sales"] / totals["write_ups"] * 100) if totals["write_ups"] > 0 else 0
    overall_ratio = (totals["sales"] / totals["opportunities"] * 100) if totals["opportunities"] > 0 else 0
    
    # Calculate projection
    days_passed = len(activities) if activities else 1
    sales_per_day = totals["sales"] / days_passed
    days_in_year = 365
    projected_sales = sales_per_day * days_in_year
    goal_projection = (projected_sales / yearly_goal * 100) if yearly_goal > 0 else 0
    
    return {
        "totals": totals,
        "ratios": {
            "write_up_ratio": round(write_up_ratio, 1),
            "close_ratio": round(close_ratio, 1),
            "overall_ratio": round(overall_ratio, 1)
        },
        "yearly_goal": yearly_goal,
        "projected_sales": round(projected_sales),
        "goal_projection": round(goal_projection, 1)
    }

# ============== ROUTES: DEMO DATA ==============
@api_router.post("/demo/seed")
async def seed_demo_data():
    """Seed demo data for testing"""
    # Create demo salesperson
    demo_id = "demo-salesperson-001"
    existing = await db.salespersons.find_one({"id": demo_id})
    
    if not existing:
        default_journey = get_default_journey()
        demo_salesperson = {
            "id": demo_id,
            "email": "demo@autosales.com",
            "password_hash": hash_password("demo123"),
            "name": "Mike Johnson",
            "phone": "970-405-8228",
            "dealership": "Premium Auto Group",
            "title": "Senior Sales Consultant",
            "subscription_status": SubscriptionStatus.ACTIVE,
            "subscription_end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
            "setup_fee_paid": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "app_name": "Mike's Auto Connect",
            "pin": "1234",
            "card_config": CardConfig().model_dump(),
            "journey_config": default_journey.model_dump(),
            "sales_goals": SalesGoals(yearly_goal=150).model_dump()
        }
        await db.salespersons.insert_one(demo_salesperson)
        
        # Create demo customers
        demo_customers = [
            {"name": "Sarah Williams", "email": "sarah@email.com", "phone": "555-0101", "journey_stage": 4, "temperature": CustomerTemperature.HOT},
            {"name": "John Davis", "email": "john@email.com", "phone": "555-0102", "journey_stage": 2, "temperature": CustomerTemperature.WARM},
            {"name": "Emily Brown", "email": "emily@email.com", "phone": "555-0103", "journey_stage": 1, "temperature": CustomerTemperature.COLD},
        ]
        
        for c in demo_customers:
            customer = {
                "id": str(uuid.uuid4()),
                "salesperson_id": demo_id,
                "is_top_client": c["temperature"] == CustomerTemperature.HOT,
                "journey_answers": {},
                "last_activity": datetime.now(timezone.utc).isoformat(),
                "created_at": datetime.now(timezone.utc).isoformat(),
                **c
            }
            await db.customers.insert_one(customer)
        
        # Create demo activities
        for i in range(7):
            date = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
            activity = {
                "salesperson_id": demo_id,
                "date": date,
                "lot_ups": 5 + i % 3,
                "phone_ups": 3 + i % 2,
                "internet_leads": 2,
                "referrals": 1 if i % 2 == 0 else 0,
                "repeat_customers": 1 if i % 3 == 0 else 0,
                "be_backs": 2,
                "opportunities": 8 + i % 4,
                "write_ups": 4 + i % 2,
                "sales": 2 if i % 2 == 0 else 1
            }
            await db.daily_activities.insert_one(activity)
    
    return {"success": True, "demo_id": demo_id, "message": "Demo data seeded"}

@api_router.delete("/demo/clear")
async def clear_demo_data():
    """Clear all demo data"""
    demo_id = "demo-salesperson-001"
    await db.salespersons.delete_one({"id": demo_id})
    await db.customers.delete_many({"salesperson_id": demo_id})
    await db.daily_activities.delete_many({"salesperson_id": demo_id})
    await db.payment_transactions.delete_many({"salesperson_id": demo_id})
    
    return {"success": True, "message": "Demo data cleared"}

# ============== ROOT ROUTES ==============
@api_router.get("/")
async def root():
    return {"message": "Pace Path - Digital Business Card API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

@api_router.get("/manifest/{salesperson_id}")
async def get_dynamic_manifest(salesperson_id: str):
    """Generate dynamic PWA manifest with salesperson's logo as icon"""
    salesperson = await db.salespersons.find_one({"id": salesperson_id}, {"_id": 0})
    
    # Default icon
    default_icon = "/icon-192.png"
    icon_url = default_icon
    
    if salesperson:
        card_config = salesperson.get("card_config", {})
        design = card_config.get("design", {})
        # Use logo_url or profile_photo_url as the app icon
        custom_icon = design.get("logo_url") or design.get("profile_photo_url")
        if custom_icon:
            icon_url = custom_icon
    
    manifest = {
        "short_name": "Pace Path",
        "name": "Pace Path",
        "description": "Move forward at your own pace",
        "icons": [
            {
                "src": icon_url,
                "type": "image/png",
                "sizes": "192x192",
                "purpose": "any maskable"
            },
            {
                "src": icon_url,
                "type": "image/png", 
                "sizes": "512x512",
                "purpose": "any maskable"
            }
        ],
        "start_url": f"/card/{salesperson_id}",
        "display": "standalone",
        "theme_color": "#0f0f10",
        "background_color": "#050505",
        "orientation": "portrait-primary",
        "scope": "/",
        "prefer_related_applications": False
    }
    
    return JSONResponse(content=manifest, media_type="application/manifest+json")

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
