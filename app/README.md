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

## Fabric recognition
Our own model (MobileNetV3 + EfficientNet-B0, fine-tuned on the team's Mirpur shop photos) runs in the browser with ONNX Runtime Web (`public/models/`, `src/lib/fabricModel.js`).
- On 247 held-out shop photos, its first guess is right 89% of the time.
- When it is at least 70% sure, it is right 99.3% of the time. It is that sure on about 6 in 10 photos, and those are filled in automatically.
- Otherwise it asks Gemini for a second opinion, or the seller taps one of the top choices.

Training code and full results are in `ml/`.

## AI and outside tools we used (rule 7.2)
| Tool | What for |
| :--- | :--- |
| Claude (Anthropic) | Helped write and review code, the training scripts and this documentation |
| Google Gemini API (`gemini-3.5-flash-lite`) | Second opinion on fabric photos (plus colour, size, grade), Bangla speech to text, buyer search |
| timm (open source, Apache-2.0) | ImageNet-pretrained MobileNetV3 and EfficientNet weights we fine-tuned |
| PyTorch, scikit-learn, ONNX, ONNX Runtime Web | Training, exporting and running our model |
| Firebase (Auth, Firestore) | Sign-in and database |
| Vercel | Hosting and serverless functions |
| React, Vite | Front end |

Training photos: 984 taken by us in Mirpur shops, plus 761 fabric photos collected from the public web (training only, not redistributed). No image or video in the app is AI-generated.
