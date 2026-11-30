<div align="center">

# Tukro

### AI marketplace for garment fabric scraps in Bangladesh

Take a photo, say it out loud, and AI does the rest.

[![Live demo](https://img.shields.io/badge/Live_demo-Open_prototype-2E4A8B?style=for-the-badge)](https://sumon-ae.github.io/tukro/)

![Aethermind 2026](https://img.shields.io/badge/Aethermind_2026-Round_1-E9A800?style=flat-square)
![Track](https://img.shields.io/badge/Track-Industry_and_Enterprise_Automation-2E4A8B?style=flat-square)
![UN SDG](https://img.shields.io/badge/UN_SDG-12.5-2F7D5B?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-5B6480?style=flat-square)

</div>

---

## Try the demo

1. Open **https://sumon-ae.github.io/tukro/**
2. Press the blue button **“ধাপে ধাপে ডেমো দেখুন”** (step-by-step demo).
3. The full flow plays by itself in about a minute and a half. A yellow caption explains each step, and you can pause, resume or stop at any time.

The app interface is in Bangla because our users, jhut traders, tailors and small entrepreneurs, are Bangla speakers.

## The problem

Bangladesh’s garment factories produce roughly 400,000 to 500,000 tonnes of fabric scraps, locally called *jhut*, every year. Most of it is sold in mixed sacks at a single low price and passes through several middlemen before it reaches a buyer.

As a result, factories don’t get a fair price, good fabric is sold cheaply, and local tailors, Facebook-commerce sellers and small workshops can’t find the material they need. Sorting is done by hand and eye, and nobody keeps a record of where the scraps end up.

## Our solution

Tukro automates three jobs that are done by hand today.

| Today | With Tukro |
| :--- | :--- |
| Fabric is sorted by eye | AI identifies fabric type, colour and grade from a photo |
| Prices are guessed | AI suggests the market rate and warns when an asking price is too low |
| Records live on paper or in memory | Every trade is logged, giving factories a recycling report |

**Sellers never have to type.** Many jhut traders are not comfortable reading or writing, so a listing is created from one photo and one spoken Bangla sentence, and the app reads the result back aloud.

**Buyers don’t need to know fabric names.** They type what they want to make, for example “summer clothes for children”, and AI finds suitable fabric.

**Payment the way people already pay.** bKash or Nagad with the money held safely until delivery, or cash on delivery.

## Who uses it

| Role | Who they are | What they do in Tukro |
| :--- | :--- | :--- |
| Seller | Jhut traders in Mirpur, Gazipur, Tongi, Savar and Narayanganj; small and mid-sized garment factories | List scraps with a photo and a spoken sentence |
| Buyer | Tailors, home-based women entrepreneurs, Facebook-commerce pages, small workshops making bags, cushions, mats or rope | Search by what they want to make, then order in small quantities |

## What works in this prototype

| Feature | Status |
| :--- | :--- |
| Colour detection from a photo | Working, runs in the browser |
| Bangla voice input | Working in Chrome |
| Quantity, price and location extracted from Bangla speech | Working |
| Listing read back aloud in Bangla | Working where the device has a Bangla voice |
| Manual correction when AI gets something wrong | Working |
| Fabric type and grade detection | Simple rules for now, trained model in the build phase |
| Search by what the buyer wants to make | Keyword-based for now, LLM in the build phase |
| Orders with held payment or cash on delivery | Demo flow |
| Seller dashboard and scrap traceability | Sample data |

Listings and orders created during the demo are saved only in the visitor’s own browser. The link **“ডেমো নতুন করে শুরু করুন”** at the bottom of the dashboard clears them.

## Architecture

The plan for the build phase:

```mermaid
flowchart LR
  A["Seller's phone<br/>photo and Bangla speech"] --> B["Image model<br/>fabric type, colour, grade"]
  A --> C["Bangla speech to text"]
  C --> D["Field extraction<br/>quantity, price, location"]
  B --> E["Price suggestion"]
  D --> F[("Listings database")]
  E --> F
  G["Buyer<br/>what they want to make"] --> H["LLM intent matching"] --> F
  F --> I["Order<br/>held payment or cash on delivery"]
  I --> J["Courier"]
  I --> K["Factory recycling report"]
```

| Layer | Technology |
| :--- | :--- |
| Frontend | HTML, CSS and JavaScript in the prototype; React or Flutter as an offline-capable PWA in the build |
| Fabric recognition | MobileNet or EfficientNet image model, fine-tuned on jhut photos from Mirpur and Gazipur |
| Bangla voice | Web Speech API, later a dedicated Bangla speech model |
| Buyer intent | LLM API |
| Backend and database | Node.js or Firebase |
| Payments | bKash and Nagad merchant APIs with held payment; courier cash on delivery |
| Delivery | Pathao and RedX courier APIs |

## Business model

- A 3 to 5 percent commission on every sale
- A monthly subscription for jhut traders who list often
- A fee for recycling reports for larger factories

## Competition

Reverse Resources, an Estonian software platform, already works in Bangladesh. It traces waste from large export factories to global brands and fibre-to-fibre recyclers.

Tukro serves the part of the market they don’t: usable fabric pieces that can be reused directly, sold in small quantities to local small entrepreneurs, through a Bangla, voice-first app that works for traders who don’t type.

## Build-phase plan

From December 11 to December 20:

1. Collect and label jhut photos, then train the fabric-recognition model
2. Build the backend, database and login
3. Add LLM-based matching for buyer requests
4. Connect bKash and Nagad payments, held payment and cash on delivery
5. Add the downloadable recycling report for factories

## Run locally

No installation is needed. Download the repository and open `index.html` in a browser.

## Team

| Name | University |
| :--- | :--- |
| [Md. Rakibul Hasan Sumon](https://github.com/Sumon-AE) | Bangladesh University of Engineering and Technology (BUET) |
| Mst. Ariba Khanam Ety | American International University-Bangladesh (AIUB) |

## License

Released under the [MIT License](LICENSE).
