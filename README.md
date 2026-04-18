# WhatsApp Loyalty CRM

WhatsApp-based loyalty and CRM system for car wash businesses in Saudi Arabia.

## Features

- Track customer visits by phone number
- Loyalty rewards: every 10th wash = free (configurable)
- Simple dashboard for staff
- WhatsApp Business API integration
- Scalable for multiple locations

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your WhatsApp Business API credentials
```

3. Start the server:
```bash
npm start
```

## API Endpoints

### Customers
- `GET /api/customers` - List all customers
- `GET /api/customers/:phone` - Get customer by phone
- `POST /api/customers` - Register new customer

### Visits
- `POST /api/visits` - Record a wash visit
- `GET /api/visits/:phone` - Get visit history

### Loyalty
- `GET /api/loyalty/:phone` - Get loyalty status
- `POST /api/loyalty/redeem` - Redeem a reward

### Dashboard
- `GET /` - Admin dashboard

## Tech Stack

- Node.js + Express
- SQLite (lightweight for MVP)
- WhatsApp Business API
