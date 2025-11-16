# 🚄 TrainWise AI - Railway Fleet Management System

> Real-time optimization and management platform for railway trainset operations

TrainWise AI is an intelligent fleet management system designed for modern railway operations. It automates trainset allocation, tracks fitness certificates, manages maintenance schedules, and optimizes fleet utilization with AI-powered decision-making—all in under 5 minutes.

[![Built with Vite](https://img.shields.io/badge/Built%20with-Vite-646CFF?style=flat&logo=vite)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-19.1.0-61DAFB?style=flat&logo=react)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org)
[![Convex](https://img.shields.io/badge/Backend-Convex-FF6F00?style=flat)](https://convex.dev)

---

## ✨ Key Features

### 🎯 Core Capabilities

- **Real-Time Fleet Optimization** - AI-powered trainset allocation in under 5 minutes
- **Safety Management** - Automated fitness certificate tracking with multi-department compliance
- **Predictive Maintenance** - ML-based job completion and failure risk prediction
- **Branding Revenue Management** - Track advertising campaigns and optimize branded trainset hours
- **Smart Alerts** - Proactive notifications for certificate expiry, critical maintenance, and operational issues
- **Role-Based Dashboards** - Specialized views for OCC, Depot Supervisors, Maintenance Engineers, and Executives

### 🛠️ Advanced Features

- **Nightly Automation** - Automated trainset allocation runs at 11 PM daily
- **Shunting Plan Optimization** - Minimize depot movements and operational overhead
- **Cleaning Schedule Management** - Coordinate cleaning crews and bay assignments
- **Audit Trail** - Complete tracking of all decisions and actions
- **Multi-Certificate Tracking** - Rolling Stock, Signalling, Telecom, HVAC, Brakes, Doors
- **Emergency Deployment** - Quick response system for unplanned service requirements

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm/yarn
- Convex account ([sign up free](https://www.convex.dev))

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd trainwise-ai

# Install dependencies
npm install

# Set up Convex
npx convex dev

# In another terminal, start the development server
npm run dev
```

Visit `http://localhost:5173` to see the application.

### Environment Setup

#### 1. Generate JWT Keys

TrainWise AI uses JWT authentication. Generate the required keys:

```bash
# Generate JWT key pair
node generateKey.mjs
```

This will output two values:

- `JWT_PRIVATE_KEY` - Private key for signing tokens
- `JWKS` - JSON Web Key Set for token verification

#### 2. Configure Convex Environment Variables

1. Open your [Convex Dashboard](https://dashboard.convex.dev)
2. Select your project
3. Navigate to **Settings** → **Environment Variables**
4. Add the following variables from the `generateKey.mjs` output:
   - `JWT_PRIVATE_KEY` - Paste the entire private key string (with spaces)
   - `JWKS` - Paste the JSON Web Key Set object

#### 3. Set Up Local Environment

Create a `.env.local` file in the project root:

```env
VITE_CONVEX_URL=your_convex_deployment_url
```

Get your Convex URL from the dashboard or from the output of `npx convex dev`.

#### 4. Run Development Servers

You need to run both Convex and Vite development servers simultaneously:

**Option A: Using Two Terminals**

```bash
# Terminal 1 - Start Convex backend
npx convex dev

# Terminal 2 - Start Vite frontend
npm run dev
```

**Option B: Using Parallel Commands (Unix/Linux/Mac)**

```bash
# Install concurrently (if not already installed)
npm install -g concurrently

# Run both servers
concurrently "npx convex dev" "npm run dev"
```

**Option C: Using PowerShell (Windows)**

```powershell
# Terminal 1
npx convex dev

# Terminal 2
npm run dev
```

The application will be available at `http://localhost:5173` with Convex backend running on its own port.

---

## 📦 Tech Stack

### Frontend

- **React** - UI framework with latest concurrent features
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **Radix UI** - Accessible component primitives
- **Lucide React** - Beautiful icons
- **Recharts** - Data visualization

### Backend & Database

- **Convex** - Real-time backend-as-a-service
- **Convex Auth** - Built-in authentication
- **Zod** - Schema validation

### Developer Tools

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **TypeScript ESLint** - TypeScript-specific linting

---

## 🏗️ Project Structure

```
trainwise-ai/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── landing/        # Landing page sections
│   │   └── ui/             # shadcn/ui components
│   ├── convex/             # Convex backend functions
│   │   ├── schema.ts       # Database schema
│   │   ├── alerts.ts       # Alert management
│   │   ├── certificates.ts # Certificate tracking
│   │   ├── jobCards.ts     # Maintenance job cards
│   │   ├── trainsets.ts    # Fleet management
│   │   ├── cleaning.ts     # Cleaning schedules
│   │   ├── branding.ts     # Branding campaigns
│   │   └── crons.ts        # Scheduled tasks
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Utility functions
│   ├── pages/              # Page components
│   │   ├── Landing.tsx     # Marketing landing page
│   │   ├── Dashboard.tsx   # Main dashboard
│   │   ├── FleetOverviewPage.tsx
│   │   ├── AlertsPage.tsx
│   │   ├── CertificatesPage.tsx
│   │   └── JobCardsPage.tsx
│   └── types/              # TypeScript type definitions
├── public/                 # Static assets
├── convex.json            # Convex configuration
├── package.json
└── vite.config.ts
```

---

## 📊 Database Schema

### Core Tables

- **trainsets** - Fleet inventory and status tracking
- **fitnessCertificates** - Multi-department compliance tracking
- **jobCards** - Maintenance work orders (Maximo integration ready)
- **inductionDecisions** - Daily allocation decisions
- **alerts** - System-wide notifications and warnings
- **cleaningSchedule** - Cleaning operations and crew assignments
- **maintenanceInspections** - Inspection workflows and reports
- **brandingCampaigns** - Advertisement revenue tracking

### Supporting Tables

- **users** - Authentication and role management
- **nightlyRuns** - Automation execution logs
- **shuntingPlans** - Depot movement optimization
- **mileageLog** - Trainset utilization tracking
- **auditLogs** - Complete action history
- **bayAvailability** - Depot capacity management

---

## 👥 User Roles

### 🎛️ Operations Control Center (OCC)

- View real-time fleet status
- Approve/override system recommendations
- Monitor service punctuality
- Handle emergency deployments
- Manage branding campaign commitments

### 🏭 Depot Supervisor

- Execute shunting plans
- Coordinate cleaning schedules
- Assign maintenance tasks
- Manage bay assignments
- Track daily operations

### 🔧 Maintenance Engineer

- Review assigned inspections
- Complete maintenance checklists
- Upload photos and findings
- Create job cards
- Track repair progress

### 🧼 Cleaning Supervisor

- Assign cleaning crews
- Monitor cleaning schedules
- Track completion status
- Manage team availability

### 📈 Executive Dashboard

- View KPIs and metrics
- Monitor fleet utilization
- Track cost savings
- Review performance trends
- Generate reports

---

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build           # Build for production
npm run preview         # Preview production build

# Code Quality
npm run lint            # Run ESLint
npm run format          # Format code with Prettier

# Convex
npx convex dev          # Start Convex development
npx convex deploy       # Deploy to production
npx convex dashboard    # Open Convex dashboard
```

---

## 🎨 Key Components

### Landing Page

- **Hero Section** - Dynamic gradient animations
- **Features Grid** - Core capability showcase
- **Stats Display** - Key performance metrics
- **Problem Statement** - Industry pain points
- **Operational Flow** - System workflow visualization
- **Roles Hub** - User persona navigation
- **CTA Section** - Sign-up conversion

### Dashboard Views

- **Fleet Overview** - Real-time trainset status cards
- **Alerts Panel** - Prioritized notification feed
- **Certificates Panel** - Expiry tracking and renewal
- **Job Cards** - Maintenance task management
- **Nightly Status** - Automation run monitoring

---

## 🔐 Authentication

Built with **Convex Auth** supporting:

- Email/password authentication
- Session management
- Role-based access control (RBAC)
- Protected routes

---

## 📱 Responsive Design

- Mobile-first approach
- Tablet optimization
- Desktop-optimized layouts
- Touch-friendly interactions
- Progressive enhancement

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is proprietary and confidential.

---

## 🎯 Roadmap

### Phase 1 (Current)

- ✅ Core fleet management
- ✅ Certificate tracking
- ✅ Alert system
- ✅ Basic authentication

### Phase 2 (Q1 2026)

- 🔄 Maximo integration
- 🔄 Advanced ML predictions
- 🔄 Mobile app (React Native)
- 🔄 SMS/WhatsApp notifications

### Phase 3 (Q2 2026)

- 📋 Passenger impact analysis
- 📋 Cost optimization algorithms
- 📋 Vendor portal integration
- 📋 Advanced analytics dashboard

---

## 💡 Use Cases

### Daily Operations

1. **Morning Briefing** - OCC reviews nightly recommendations
2. **Service Allocation** - Approve trainsets for service
3. **Shunting Execution** - Depot moves trainsets to positions
4. **Live Monitoring** - Track in-service performance
5. **Evening Planning** - Set up next day's requirements

### Maintenance Workflow

1. **Alert Generation** - System flags upcoming maintenance
2. **Assignment** - Supervisor assigns to engineer
3. **Inspection** - Engineer completes checklist
4. **Documentation** - Photos and findings uploaded
5. **Verification** - Supervisor signs off completion

### Certificate Management

1. **Expiry Monitoring** - 30/60/90 day alerts
2. **Renewal Coordination** - Multi-department communication
3. **Document Upload** - Digital certificate storage
4. **Compliance Tracking** - Audit-ready history
5. **Automated Blocking** - Prevent expired trainset deployment

---

## 🙏 Acknowledgments

Built with modern web technologies and powered by Convex for real-time data sync.

Special thanks to:

- Railway operations teams for domain expertise
- Open source community for amazing tools
- Early adopters for valuable feedback

---

**⚡ Optimizing Railway Operations, One Trainset at a Time**
