# FormFlow — Multi-Tenant Enterprise Form Builder & Analytics

A containerized, three-tier multi-tenant form builder and response analytics platform built with **React**, **Node.js/Express**, **PostgreSQL**, and **Docker Compose**.

## Architecture & Access Tiers

FormFlow enforces strict role-based access control (RBAC) and tenant isolation across three user levels:

1. **Superadmin (`superadmin`)**
   * Provisions tenant companies and creates primary Employer Admin credentials.
   * Manages the global drag-and-drop component palette (create, edit, enable/disable, or delete field types).
2. **Employer Admin (`employer`)**
   * Designs custom internal forms using a drag-and-drop builder backed by Superadmin-approved components.
   * Creates and manages employee accounts scoped strictly to their own company.
   * Views response analytics (Pie charts, Bar graphs, submission timelines, numeric min/max/averages, and individual submission tables) isolated to their company's forms.
3. **Employee (`employee`)**
   * Views and submits active forms belonging exclusively to their employer.
   * Has zero read access to other employees' responses or other companies' forms.

All three roles can click their profile badge in the top navigation bar to personalize their account password.

## Supported Form Components (14 Built-In Types)

* **Text & Numbers:** Short Text (`text`), Paragraph Text (`textarea`), Numeric Input (`number`), Percentage Slider 0–100% (`slider`)
* **Choices & Scales:** Dropdown Menu (`select`), Single Choice Radio (`radio`), Multiple Choice Checkboxes (`checkbox`), 1–5 Star Rating (`rating`), Yes / No Toggle (`boolean`), NPS Score 0–10 (`nps`)
* **Structured Inputs:** Date Picker (`date`), Time Picker (`time`), Work Email (`email`), Document / URL Link (`url`)

## Tech Stack

* **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide Icons, Nginx (reverse proxy)
* **Backend:** Node.js 20, Express, JWT Authentication, `bcryptjs`
* **Database:** PostgreSQL 16 (with automatic schema initialization and idempotent seed data)
* **Infrastructure:** Docker & Docker Compose

## Quick Start

### Prerequisites
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

### 1. Configure Environment Variables
Copy the example environment file and update the credentials if desired:

**Windows (Command Prompt):**
```cmd
copy .env.example .env