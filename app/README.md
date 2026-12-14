# Tukro app (build phase)

The working Tukro app, built from December 13, 2026 for the Aethermind 2026 final.
The round-1 prototype stays at the repository root (`index.html`, live at https://sumon-ae.github.io/tukro/).

## Stack
- React + Vite, Bangla interface
- Firebase Authentication (Google or guest) and Cloud Firestore
- Vercel serverless functions in `api/` call the Gemini API; the key never reaches the browser
- `src/data/fabrics.js`: 19 fabric types, plus accessories (buttons, zippers, lace) and three kinds of chindi (cutting scraps), with prices and uses from our two Mirpur field visits (29 fabric shops on Dec 13; 8 accessory shops and 31 jhut shops on Dec 14, 2026)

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
| listings/{id} | sellerId, shop, fabricId, fabricBn, cat (fabric/acc/scrap), unit (kg/gaz), color, size (than/large/small), grade (A/B/C), kg, kgLeft, price, area, thumb, ai (what the AI said and what the seller chose), market |
| orders/{id} | listingId, sellerId, buyerId, qty, price, total, pay (bkash/nagad/cod), status 0-4 |
| trades/{id} | fabricId, price, qty, size, grade, area: one row per finished deal, no names (feeds the price engine) |
| wants/{id} | buyerId, query, fabricIds, qty, area, open: what a buyer is looking for |

Order status: 0 requested, 1 accepted by seller, 2 shipped, 3 received by buyer, 4 money reached seller. Placing an order reserves the kilograms in one transaction. Rules are in `firestore.rules`.

## How AI works in Tukro
Gemini is used for seeing and hearing. The decisions are made by our own code and data.

| Job | Who does it | Where |
| :--- | :--- | :--- |
| Name the item in a photo | Gemini, limited to our own catalogue of 19 fabrics, accessories and 3 kinds of chindi | `api/classify.js` |
| Second opinion on the photo | **Our own model** (MobileNetV3 + EfficientNet-B0, trained by us, runs in the phone's browser) | `src/lib/fabricModel.js`, `ml/` |
| Bangla speech to text | Gemini | `api/voice.js` |
| Quantity, price and place from the words | **Our parser**: Bangla number words (দেড়শো, আড়াইশো), মণ to kg, গজ, area names | `src/lib/ai.js`, `src/lib/bn.js` |
| Fair price for each item | **Our price engine**: the field survey (68 Mirpur shops) as the starting point, then updated from every finished deal and live listing, weighted by recency, area, piece size and grade | `src/lib/market.js` |
| Underselling warning | **Our price engine**: warns a seller who asks far below the going rate, and shows buyers a "কম দাম" tag | `src/lib/market.js` |
| Best match for a buyer | **Our matching engine**: item fit, distance, price against the going rate, grade and enough stock | `src/lib/match.js` |
| Buyer wants and demand board | **Our matching engine**: a buyer leaves a want; sellers see what buyers are waiting for; new listings that fit are flagged to the buyer | `src/lib/match.js` |
| Learning loop | Every listing stores what the AI said and what the seller chose. The dashboard shows how often the AI was right, and the corrections become training data | `src/screens/Dashboard.jsx` |

### Our own model
- Trained on our shop photos plus web photos, in two versions: 12 fabrics, and 20 items including accessories. Training code and full results are in `ml/`.
- On 247 held-out photos, its first guess is right 89% of the time. When it is at least 70% sure, it is right 99.3% of the time.
- On the team's own real phone photos Gemini was more reliable, so Gemini answers first. Our model runs right after, without making the seller wait.
- If both agree, the app says so. If they differ, the seller gets a one-tap choice.
- With no internet, our model answers alone.

## Home banner
The painted banner on both home screens tells Tukro's story: a garment factory by the river, a van carrying jhut to a small shop, bunting and a boat sail sewn from scraps. It is drawn in code (`art/scene.py`, written with Claude's help; SVG shapes rendered to WebP, about 25 KB each), not made by an image-generation model, in morning, evening and night colours. The tag on it counts the kilos of jhut sold through Tukro today (SDG 12.5), from finished deals only.

## Sign-in
Anyone can look around without an account. An account is asked for only to sell, order or leave a want: Google in one tap, or email and password (free on the Firebase Spark plan; phone OTP was left out because SMS costs about ৳20 each in Bangladesh). A guest who signs up keeps what they did as a guest.

## AI and outside tools we used (rule 7.2)
| Tool | What for |
| :--- | :--- |
| Claude (Anthropic) | Helped write and review code, the training scripts and this documentation |
| Google Gemini API (`gemini-3.5-flash-lite`) | Reads seller photos (item type from our catalogue, colour, size, grade), Bangla speech to text, buyer search |
| timm (open source, Apache-2.0) | ImageNet-pretrained MobileNetV3 and EfficientNet weights we fine-tuned for our backup model |
| PyTorch, scikit-learn, ONNX, ONNX Runtime Web | Training, exporting and running our model |
| Firebase (Auth, Firestore) | Sign-in (guest browsing, Google, email and password) and database |
| Vercel | Hosting and serverless functions |
| React, Vite | Front end |
| Fluent Emoji Flat (Microsoft, MIT licence) | Colour picture icons, so traders who read little can find things by picture |
| Fontsource (Hind Siliguri, Noto Sans Bengali, Galada; SIL Open Font Licence) | Bangla fonts, served from our own site |

Training photos: the team photographed 25 or more pieces of each fabric in Mirpur shops (400+ photos). The rest were collected from the public web, used for training only and not redistributed. The test photos are a mix of both. No image or video in the app comes from an image-generation model.
