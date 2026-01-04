# AutoConnect - Digital Business Card Platform for Automotive Sales

## Original Problem Statement
Build a subscription-based, highly customizable digital business card platform for Automotive Sales Professionals featuring:
- Deeply customizable digital business card
- Customer-paced "Journey to the Sale" wizard
- Private Sales Performance Tracker
- Hidden salesperson dashboard (5-tap + PIN access)
- Platform-owner (InVested Partners) master admin
- Subscription billing with grace periods and suspension logic

## User Personas

### 1. Automotive Salesperson (Primary User)
- Needs digital presence to connect with customers
- Wants to track customer progress without being pushy
- Values private sales performance tracking
- Requires easy card customization

### 2. Customer
- Views digital business card
- Can start "Journey to the Sale" at their own pace
- No account required to view card
- Only creates account to start journey

### 3. Platform Owner (InVested Partners)
- Master admin access to view subscription statuses
- Cannot see sales/customer data (privacy)
- Manages billing and platform health

## Core Requirements

### Authentication & Access
- [x] Salesperson registration/login with JWT
- [x] Master admin login (InVested / 9988)
- [x] Secret dashboard access (5 taps + 4-digit PIN)

### Digital Business Card
- [x] Customizable colors (background, accent, text)
- [x] Texture options (carbon fiber, leather, brushed metal)
- [x] Typography customization (header/body fonts)
- [x] Contact info (phone, email, website, social links)
- [x] Custom action buttons
- [x] "Why This App Exists" purpose statement
- [x] QR code and link sharing

### Journey to the Sale
- [x] 6-stage wizard with customizable questions
- [x] Default stages: Interest, Needs, Budget, Trade-In, Credit, Vehicle Selection
- [x] Progress tracking
- [x] Customer temperature categorization (Hot/Warm/Cold)

### Sales Tracker
- [x] Daily activity logging
- [x] Funnel metrics (opportunities → write-ups → sales)
- [x] Performance ratios calculation
- [x] Yearly goal tracking with projections

### Subscription & Billing
- [x] $99 one-time setup fee
- [x] $37/month subscription
- [x] First month free after setup
- [x] Stripe integration (test mode)
- [x] Grace period and suspension logic

### PWA Features
- [x] manifest.json with app identity
- [x] Service worker for offline support
- [x] Add to Home Screen functionality

## What's Been Implemented (January 4, 2026)

### Backend (FastAPI + MongoDB)
- Complete authentication system
- Card configuration management
- Customer journey tracking
- Sales activity and stats endpoints
- Stripe payment integration
- Master admin endpoints
- Demo data seeding/clearing

### Frontend (React + Tailwind)
- Auth pages (login/register/admin)
- Digital business card view with textures
- Dashboard with 6 sections:
  - Overview with stats
  - Card Design Editor
  - Customer List with filtering
  - Sales Tracker with activity logging
  - Billing management
  - Settings (app name, PIN, demo data)
- Admin dashboard for InVested Partners
- Payment success page
- Suspended account page
- PWA support

## Tech Stack
- Backend: FastAPI, MongoDB, Motor
- Frontend: React 19, Tailwind CSS, Shadcn/UI
- Payments: Stripe (emergentintegrations)
- PWA: Workbox

## Prioritized Backlog

### P0 (Critical - Done)
- [x] Core authentication
- [x] Business card display
- [x] Dashboard framework
- [x] Basic Stripe integration

### P1 (High Priority - Next)
- [ ] Image upload for logo/profile photo
- [ ] Journey question customization UI
- [ ] Payment webhook testing with real Stripe
- [ ] Email notifications for subscription events

### P2 (Medium Priority)
- [ ] Push notifications for new customer activity
- [ ] Export sales data to CSV
- [ ] Multiple card themes/templates
- [ ] Customer chat/messaging

### P3 (Nice to Have)
- [ ] Analytics dashboard
- [ ] Referral tracking
- [ ] Multi-dealership support
- [ ] White-label options

## Demo Credentials
- Salesperson: demo@autosales.com / demo123
- Admin: InVested / 9988
- Demo Salesperson ID: demo-salesperson-001

## URLs
- Business Card: /card/{salesperson_id}
- Journey: /journey/{salesperson_id}/{customer_id}
- Dashboard: /dashboard/*
- Admin: /admin/dashboard
