# County Line Hill Country Help

I need to build a website for contract labor company. I run the office and my husband is the contract labor. He does all sorts of handyman jobs, lawncare and landscape work, car detailing, moves furniture, small engine repair, anything other than electrical work. I need a site that shows services, has photo gallery of work he has done and possibly an estimate generator and booking option. Rebrand to County Line Property and Equipment, located in Johnson City TX. The automated calculator — build an instant ballpark estimate from standard rates, with a note that final pricing may vary by job. Starting with the homepage and service listings in the Hill Country Heritage style.

Locked:
- Visual direction: Hill Country Heritage.
  - Palette tokens: Forest Green (`#1f3d2b`), Deep Pine (`#2c5a3c`), Warm Cream (`#f6eedb`), Light Tan (`#e7d7b4`), Sunset Amber (`#e08a1e`), Warm Gold (`#f2b544`), Dark Charcoal (`#25231f`).
  - Typography: Display font 'Alfa Slab One', body and UI font 'Work Sans' or clean grotesque sans.
  - Logo: Use the attached CleanLogo.png emblem for County Line Property and Equipment (ranch house, mower, ATV, chainsaw, Maintain • Repair • Improve ribbon).
- Company details:
  - Name: County Line Property and Equipment
  - Location: Johnson City, TX (serving Blanco County and the surrounding Texas Hill Country within a ~30-mile radius)
  - Taglines: "Maintain • Repair • Improve" and "Local. Reliable. Here to Help."
  - Scope rule: Clear note and badges stating "No electrical work" across services and headers.
  - Team roles: Jenn runs the office (quotes, inquiries, scheduling, customer communications); Jerm performs on-site contract labor and equipment work.
- Core Services (5 categories):
  1. Lawn & Property Care (mowing, acreage maintenance, seasonal cleanup, edging, brush clearing)
  2. Small Engine & ATV Repair (lawnmowers, chainsaws, ATVs, power equipment tune-ups and blade sharpening)
  3. Handyman Repairs & Property Maintenance (fences, gates, fixtures, drywall/woodwork repairs, organizing)
  4. Auto & Equipment Detailing (trucks, SUVs, ATVs, utility vehicles, farm equipment)
  5. Furniture Moving & Heavy Lifting (furniture transport, loading/unloading, local hauls)
- Estimate Calculator:
  - Instant automated ballpark estimator based on standard base rates.
  - Interactive controls: Service category selection, job scope sliders (e.g. yard acreage 0.25 to 5+ acres, vehicle size/detailing package, estimated repair/handyman hours).
  - Prominent variance disclaimer: "Important: This is a ballpark estimate based on standard rates. Final pricing may vary based on exact on-site conditions, debris, or materials needed. Jenn will review and confirm before work starts."
  - Booking request capture: Customer name, phone number (for SMS/call confirmation), address in Johnson City / Hill Country area, preferred date/time window, job notes, and photo upload dropzone.
- Photo Gallery:
  - Filterable tabs: All, Lawncare, Detailing, Repairs, Mowers & Small Engines.
  - Before & after comparison cards showcasing real contract labor and equipment maintenance.
- Trust & Office Contact:
  - "Meet Jenn & Jerm" section: Jerm on-site for labor, Jenn managing quotes and schedules.
  - Prominent direct call and text buttons for Jenn at the office ((830) area code / Johnson City).
  - Operating hours and licensed/insured badges.

Open:
- Responsive adaptation for mobile phones (393x764), tablet, and desktop (1280x832).
- Dynamic pricing logic that recalculates instantly as the user adjusts parameters in the calculator.
- Form submission state management: confirmation view showing the submitted details, estimated ballpark total, and next steps ("Jenn will call or text you within 2 business hours").
- Quick-call / SMS floating buttons or header links for mobile users.
- Clean local photography and asset integration fitting the Texas Hill Country ranch and property aesthetic.

build a real working app, not a clickable prototype; the screen and kit files show layout, content and look (a wireframe's, structure only) and are never code to copy. The screens are the moments the user designed, not the whole product. Before building, walk through each flow as its user would and design what the pictures leave out, as a product designer would for this product: the steps a flow needs to finish and how the app responds to what the user does, including the moments its users will actually run into, like waiting on something or finding nothing yet. Add nothing a user of this product would never meet, and keep an app the user wants simple, simple. Never leave a step the product's core flows need as "coming soon", unless the brief says the user chose to. Where such a step needs an outside service, build every part up to it and say in your reply what's left to connect. Fill product gaps only, never a look the design set: an added step reuses the UI kit's tokens, chrome and parts and the nearest designed screen's layout, with no new visual direction. Look at every screen's picture before writing code; design.md says which picture or sheet holds each screen. Open the UI kit's shells and parts HTML for the header, tab bar, composer and components, not only its tokens. Use each finished screen's copy exactly as design.md lists it; never invent copy for one. A wireframe under design.md's Wireframes gives structure only: build it in the design's look, as design.md says. The screens' photos are placeholders for the mockups only: replace every photo design.md lists with the user's own upload for it, else as design.md says (a photo without people re-composed with imagegen--edit_image from it as a reference, a photo of people generated from its brief and never from the photo), and ship no set photo or its URL. For a design that came with no design.md, every photo on assets.lovable.dev or images.unsplash.com is a set photo: replace it with the user's own upload for it, else a new image generated for its slot, any person in it one who doesn't exist, never from the photo or a picture showing it. Build and check each screen at the canvas it was drawn at: phone 393×764, tablet landscape 1133×744, tablet portrait 744×1133, desktop 1280×832. After building, screenshot the app at those sizes and states, compare each finished screen with its picture, and fix every visual difference you didn't choose; check a wireframe's screen against its structure, never its grey look. End your reply with "Changed from the mockups": each deliberate change and why, and "Added beyond the mockups": each step, state or interaction you built that no screen shows.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://county-line-hill-country-help.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6ba69349-916f-45a3-9428-ade9b7d735bf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
