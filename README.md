# ZYARO — Premium Performance Sportswear

Full-stack e-commerce storefront for **ZYARO**, built with React, Vite, Tailwind CSS, Express, and SQLite (`node:sqlite`).

## Features
- **5 Core Categories**: T-Shirts, Pants, Shorts, Bags (Unisex), and Compression Wear across Men and Women.
- **Minimalist Editorial Storefront**: Full-screen Hero video component (`src/components/HeroSection.tsx`), 5 Category Cards, 4-column New Arrivals grid, Brand Story strip, and Footer.
- **Catalog & Product Detail Pages**: Multi-attribute search & filters (category, gender, size, colour, price range, sort), 4-angle gallery with neutral studio placeholders for unphotographed angles, stock indicators (`Only X left` / `Out of stock`), Size Guide, Indian Pincode delivery check, and verified athlete reviews.
- **Cart, Wishlist & Checkout**: Persistent cart & wishlist, coupon validation (`ZYARO10`, `VELOCITY500`, `FIRST20`), guest checkout, Razorpay (UPI, Cards, Netbanking) + Cash on Delivery, order confirmation receipt, and printable GST Tax Invoice.
- **Account & Order Tracking**: Email/password & Google Sign-In, saved delivery addresses, live order tracking (`ZYR-2026-1042` sample order), and order history.

## Folder Structure
```text
├── public/
│   ├── categories/              # Unique category cover photos
│   ├── products/{cat}/{slug}/   # Unique 4:5 studio product photography
│   ├── brand-story.jpg          # Editorial studio banner
│   └── zyaro-logo.png           # ZYARO mark fallback
├── server/
│   ├── db.ts                    # Relational SQLite schema (14 tables)
│   ├── seed.ts                  # 30 seeded products, variants, coupons & reviews
│   └── routes.ts                # Express REST API (/api/*)
├── src/
│   ├── components/              # Navbar, Footer, HeroSection, ProductCard, BrandLogo
│   ├── context/                 # StoreContext (cart, wishlist, auth, coupons)
│   ├── pages/                   # Home, Shop, PDP, Cart, Wishlist, Checkout, Account, Orders, Info
│   └── types/                   # Shared TypeScript interfaces
├── server.ts                    # Express + Vite server entry point (port 3000)
└── .env.example                 # Environment variables template
```

## Setup & Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and optionally configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `GOOGLE_CLIENT_ID`, and `SESSION_SECRET`.
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build for production & start:
   ```bash
   npm run build
   npm start
   ```
