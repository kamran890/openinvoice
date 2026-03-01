# OpenInvoice

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)
![Contributions welcome](https://img.shields.io/badge/contributions-welcome-brightgreen.svg)
![Status](https://img.shields.io/badge/status-active-0f766e)

OpenInvoice is an open-source invoicing workspace for creating professional invoices.

## Tech Stack

- Frontend: React + TypeScript + Vite
- Backend: Express + TypeScript
- Database: MongoDB (Mongoose)
- UI: shadcn-style component organization + custom CSS
- PWA: manifest + service worker
- File storage (current): local mock S3-style adapter
- Deployment: Docker Compose (`frontend`, `backend`, `mongo`)

## Current Features

- Customer management
- Multi-step invoice wizard (company -> VAT -> items -> review)
- Invoice lifecycle: draft -> issued -> paid (with payment date)
- PDF generation + in-app PDF preview + download
- Dashboard KPIs + charts
- Company profile and invoice policies
- PWA support (installable)


## Dev

Make sure MongoDB is running (locally or via Docker).


```
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip nodeenv
nodeenv -n lts .nodevenv
source .nodevenv/bin/activate
cd openinvoice
cp frontend/env.example frontend/.env
cp backend/env.example backend/.env
npm install
npm run dev
```

## Docker Run

```bash
cd openinvoice
cat backend/env.example.compose frontend/env.example > .env.compose
docker-compose --env-file .env.compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`
- MongoDB: `mongodb://localhost:27017`

## Demo Data (One Command)

Populate realistic demo customers, invoices, notifications, and chart data:

```bash
cd openinvoice
MONGODB_URI=mongodb://localhost:27017/openinvoice npm run demo:seed
```

This resets demo entities (`customers`, `invoices`, `invoice_emails`, `invoice_sequences`) and loads a fresh dataset.

## Contribution Guide

Contributions are welcome. For contribution flow, coding standards, and PR checklist, see [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT. See [LICENSE](./LICENSE).
