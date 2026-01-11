# MediAlloc - Hospital Bed and Resource Allocation System

## Overview

MediAlloc is a hospital bed and resource allocation system designed to optimize patient admissions, bed management, and resource tracking. The application provides predictive analytics for patient admissions, dynamic priority queue management based on clinical acuity scores (ESI levels 1-5), and real-time monitoring of hospital capacity including "phantom beds" (virtual capacity from expected discharges).

Key capabilities include:
- Dashboard with occupancy rates, bed availability, and critical patient counts
- Patient admission and discharge workflow with acuity-based prioritization
- Bed assignment and release management
- Resource inventory tracking (equipment, staff, medication)
- Admission predictions visualization with charts

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Charts**: Recharts for data visualization
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared/ for shared)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints defined in shared/routes.ts with Zod validation schemas
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: shared/schema.ts contains all table definitions

### Data Layer
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **Tables**: departments, patients, beds, resources, predictions
- **Schema Validation**: drizzle-zod for generating insert/select schemas from table definitions

### Build System
- **Development**: tsx for running TypeScript directly, Vite dev server with HMR
- **Production**: esbuild bundles server to dist/index.cjs, Vite builds client to dist/public
- **Database Migrations**: drizzle-kit push for schema synchronization

### Project Structure
```
client/           # React frontend
  src/
    components/   # Reusable UI components
    pages/        # Route page components
    hooks/        # Custom React hooks (use-hospital.ts for API)
    lib/          # Utilities and query client
server/           # Express backend
  routes.ts       # API route handlers
  storage.ts      # Database operations
  db.ts           # Database connection
shared/           # Shared between client and server
  schema.ts       # Drizzle table definitions
  routes.ts       # API contract with Zod schemas
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via DATABASE_URL environment variable
- **connect-pg-simple**: Session storage for PostgreSQL

### UI Component Library
- **shadcn/ui**: Pre-built Radix UI components styled with Tailwind
- **Radix UI primitives**: Dialog, Select, Tabs, Toast, Tooltip, and many others

### Data Handling
- **Zod**: Runtime validation for API inputs and outputs
- **date-fns**: Date formatting and manipulation

### Development Tools
- **Replit Plugins**: vite-plugin-runtime-error-modal, vite-plugin-cartographer (dev only)