# Tukro app (build phase)

The working Tukro app, built from December 13, 2026 for the Aethermind 2026 final.
The round-1 prototype stays at the repository root (`index.html`, live at https://sumon-ae.github.io/tukro/).

## Stack
- React + Vite, Bangla interface
- Firebase Authentication (Google or guest) and Cloud Firestore
- Vercel serverless functions in `api/` call the Gemini API; the key never reaches the browser
- `src/data/fabrics.js`: 19 fabric types, prices and uses from our Mirpur 10 field research (29 shops, Dec 13, 2026)

## Run on your computer
```bash
cd app
npm install
cp .env.example .env.local   # then fill in the Firebase values
npm run dev                  # http://localhost:5173
```
Without Firebase values the app runs in local mode (data stays in your browser).
The AI functions in `api/` run on Vercel (`vercel dev` locally); without them the app falls back to on-device rules.

## Data model (Firestore)
| Collection | Fields |
| :--- | :--- |
| users/{uid} | name, role, shop, area, phone |
| listings/{id} | sellerId, shop, fabricId, fabricBn, color, size (than/large/small), grade (A/B/C), kg, kgLeft, price, area, thumb, ai |
| orders/{id} | listingId, sellerId, buyerId, qty, price, total, pay (bkash/nagad/cod), status 0-4 |

Order status: 0 requested, 1 accepted by seller, 2 shipped, 3 received by buyer, 4 money reached seller. Placing an order reserves the kilograms in one transaction. Rules are in `firestore.rules`.
