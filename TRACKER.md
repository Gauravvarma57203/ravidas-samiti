# Website Tracker: श्री गुरु रविदास अखाड़ा समिति, सागर

**Last updated:** 23 December 2026  
**Now:** Phase 5 is built and ready to review: partner shops, store, wedding packages, pilgrimages, elections and an installable phone app. Online voting is practice only and stays locked on a public website until an independent security audit. Real online payment waits for the samiti's Razorpay account. SMS, WhatsApp, email and OTP wait for the provider account and DLT registration.  

**Status:** ⬜ To do · 🔨 Building · 👀 Ready for your check · ✅ Done · ⛔ Waiting on client

## Progress

| Phase | Done | Total |
|---|---|---|
| 1. Public website | 4 | 16 |
| 2. Members and admin | 0 | 16 |
| 3. Matrimonial, jobs and events | 0 | 12 |
| 4. Payments and bookings | 0 | 11 |
| 5. Partner network, store and elections | 0 | 8 |
| **All** | **4** | **63** |

## Phase 1: Public website

Anyone can visit and learn about the samiti. No login.

| No. | Item | Status | Notes |
|---|---|---|---|
| 1.1 | Project setup: code, database, Hindi fonts, test site | ✅ | Website and database run in Docker |
| 1.2 | Design: colours, logo, header, dropdown menus, footer, mobile layout | ✅ | Deep blue, white and gold (design 1 colours), asked for by the client on 31 December 2026. No green anywhere. The earlier saffron version is saved on GitHub as `design-saffron`. Emblem redrawn from the client's mockup; original logo still needed |
| 1.3 | Home page: banner, news, events, Join and Donate buttons | 👀 | News, events and Support us button added. News and events appear once added in the admin |
| 1.4 | About: history, gotra search, culture, bye-laws PDF | 👀 | Draft text ready. Samiti to supply local history, gotra list and bye-laws PDF; gotra search starts when the list is added |
| 1.5 | हमारे महापुरुष: dropdown and biography pages | ✅ | Drafts ready. Samiti must approve the text; Sant Kashi Dass Ji's details and other mahapurush still needed |
| 1.6 | हमारे गुरु घर और कार्यालय: temples, offices, 8 life-cycle services | 👀 | Draft text for temples, main office and 8 life-cycle services. Ceremony rates show once the samiti confirms them (4.5) |
| 1.7 | Organization: national, state, district, youth and women's committees | 👀 | Pages ready. Samiti to supply names, posts, photos and phone numbers |
| 1.8 | Events calendar, news, photo/video gallery, e-magazine | 👀 | Pages ready and filled from the admin |
| 1.9 | Properties: dharamshala, hostels, temples, institutions (information only) | 👀 | Page ready. Samiti to supply addresses and facilities |
| 1.10 | Education and career information pages | 👀 | Government scholarships, papers needed and guidance |
| 1.11 | Welfare help pages: health, legal aid, government schemes | 👀 | Ayushman, free legal aid and helplines |
| 1.12 | Recruitment page: computer operator vacancy and application form | 👀 | Form works; applications show in the admin. Samiti to confirm qualifications, pay and locations |
| 1.13 | Contact form with reason: satsang/programme, complaint, other | ✅ | Saves to the database. Double-click read-messages.cmd to open messages in Excel |
| 1.14 | Privacy policy, terms, refund policy, FAQs, social links | 🔨 | Draft policies and FAQs ready, need samiti approval. Social links waiting for the addresses |
| 1.15 | Simple admin login to edit pages, news, events and photos | 👀 | http://localhost:3000/admin. One shared password (ADMIN_PASSWORD in .env); personal logins come in Phase 2 |
| 1.16 | Testing on mobile, then launch on the domain | ⬜ | |

## Phase 2: Members and admin

Families register, admins verify them, members log in.

| No. | Item | Status | Notes |
|---|---|---|---|
| 2.1 | Mobile OTP login | 🔨 | Login works with mobile number and password. SMS OTP to be added after the samiti's DLT registration |
| 2.2 | Registration dropdown by type: student, shopkeeper, employee, politician, sadhu/sant | 👀 | One family form; each member's type asks its own questions |
| 2.3 | 12 occupation groups with their sub-categories | 👀 | All 12 groups and their sub-categories in the family form |
| 2.4 | Temple/office registration and login with the 11 posts | 👀 | Form with the 11 posts, own login, same approval steps as families. Verified ones appear on the temples and offices pages |
| 2.5 | Family census form, including consent and declaration | 👀 | Head, address, all members, blood donation and phone privacy choices, declaration. Text needs samiti approval |
| 2.6 | Offline entry: ward/village in-charge fills the form for a family | 👀 | In-charge enters the signed paper form in the admin and sees only the families they entered |
| 2.7 | Admin approval queue with district recommendation | 👀 | District recommends, then state or national approves, or returns it with a reason. Full history kept |
| 2.8 | Access by national, state and district level | 👀 | National, state, district and ward logins, created by the main admin. Each sees only its own area |
| 2.9 | Member dashboard: profile and family members | 👀 | Family sees its status, edits details, adds members and changes its password |
| 2.10 | Digital ID card with QR code | 👀 | One card per checked adult; download, print, and a scan page showing if it is valid. Stamped as a sample until SITE_URL is set at launch |
| 2.11 | Directory search, with phone numbers for verified members only | 👀 | Search by name, city, district, PIN code or work. Verified members only; adults only; phone number only with the family's permission |
| 2.12 | Blood donor search by group and city | 👀 | Search by blood group and place. Only members aged 18 to 60 whose family agreed. Private numbers go through the samiti |
| 2.13 | NRI/outstation and senior citizen lists | 👀 | In the staff reports tab, with Excel and PDF, by area. Not shown to other members, because the site promises that ages are private |
| 2.14 | Live counts on the home page | 👀 | Verified families, members, districts, temples and offices. Hidden until the first family is verified. Matrimonial count to be added with that phase |
| 2.15 | Excel/PDF reports for census and donors | 👀 | Excel, and PDF through the browser's print window. By area, for district level and above; every report opened or downloaded is logged. Finance reports are in 4.11 |
| 2.16 | Security and privacy check before real family data goes in | 👀 | Checked and fixed on this computer, with daily encrypted backups and a tested restore. Launch steps are in SAFETY.md |

## Phase 3: Matrimonial, jobs and events

Services for verified members.

| No. | Item | Status | Notes |
|---|---|---|---|
| 3.1 | Matrimonial registration form with photo, kundli and ID upload | 👀 | Only verified families, for members already checked. Groom 21+, bride 18+. Photo, kundli and proof are private |
| 3.2 | Document checks and admin approval | 👀 | State, district and national logins check profiles in their own area. Proof of identity is deleted on approval. Any later change goes back for checking |
| 3.3 | Bride/groom search with filters | 👀 | Age, education, work, income, marital status, place and gotra. Only families with a checked profile of their own can search |
| 3.4 | Send, accept or decline interest; contact shared only after both agree | 👀 | Number, address, birth time, health and kundli stay hidden until both agree. Either family can end it later |
| 3.5 | Biodata PDF download | 👀 | Opens the print window; choose "Save as PDF" |
| 3.6 | Success stories | 👀 | Added in the admin under news and events, with the couple's consent |
| 3.7 | Parichay sammelan and mass-marriage registration | 👀 | Registration opens on the event page. Mass-marriage couples get a pass only after the samiti approves. The fee is paid from the pass page |
| 3.8 | Event passes | 👀 | QR pass, seat limit, and one entry per pass on the event day. Checked at /admin/events/check |
| 3.9 | Job board: post jobs and apply | 👀 | Verified members post after a check and see the applications. The samiti's own recruitment form stays |
| 3.10 | Scholarship applications and achievers list | 👀 | Application with mark sheet, checked by the samiti. Achievers list is public |
| 3.11 | Business and professional directory | 👀 | Public list with search by work and city, after a check |
| 3.12 | Bulk SMS, WhatsApp and email | ⛔ | Ready: notices on members' pages, WhatsApp sharing by hand, and an Excel number list. Automatic SMS, WhatsApp and email need a provider account and DLT |

## Phase 4: Payments and bookings

Money comes in, receipts go out.

| No. | Item | Status | Notes |
|---|---|---|---|
| 4.1 | Payment gateway: UPI, cards, net banking | 🔨 | Built for Razorpay: UPI, cards and net banking on its page. Tested only with a pretend payment company. Needs the samiti's own Razorpay account and one real test before opening |
| 4.2 | Donations with automatic receipts (80G only if approved) | 👀 | Receipt with number, amount in words and QR check, online or written at the office. No 80G wording until the main admin adds the approved text |
| 4.3 | Membership and registration fees | 👀 | Membership, matrimonial and mass-wedding fees set by the main admin; 0 means no fee. Can be forgiven for a poor family. Membership is counted per financial year |
| 4.4 | Receipt history in the member dashboard | 👀 | "Receipts and bookings" on the member page |
| 4.5 | Sanskar booking: service, date, rate card, kit | 👀 | Rate card from the client's sheet, with kit. The page stays hidden until the samiti confirms the rates and switches it on |
| 4.6 | Acharya assignment, travel cost and 80/20 split report | 👀 | Acharya chosen by the area's committee; travel added only beyond 10 km. 80/20 report with payouts recorded |
| 4.7 | Free-service requests for poor families | 👀 | Asked for in the wedding and last-rites form. The committee approves or refuses with a reason |
| 4.8 | Sanskar certificates: marriage and naming | 👀 | A4 with QR check. Couple must be 21 and 18. It says that legal registration is separate |
| 4.9 | Dharamshala/bhawan availability calendar and booking | 👀 | Public calendar shows only free or booked days. The same day can never be booked twice |
| 4.10 | Hostel admission application | 👀 | Form with the hostel's rules; the area's committee admits or refuses |
| 4.11 | Refunds, finance reports and published audit reports | 👀 | Refunds online or by hand, accounts by date with Excel and PDF, and audit PDFs on the public site |

## Phase 5: Partner network, store and elections

The larger long-term services.

| No. | Item | Status | Notes |
|---|---|---|---|
| 5.1 | Partner business registration, documents and MOU | 👀 | Form with FSSAI, GST or Gumasta papers and a printable MOU. The area committee approves. MOU wording is a draft |
| 5.2 | Verified Partner badge, approved rate cards, ratings and complaints | 👀 | Badge for one year; it disappears when the licence or badge expires. Only the national committee approves rates and price changes. Ratings are public, complaints are not |
| 5.3 | Wedding packages: tent, catering, band, photography | 👀 | The national committee builds a package from approved rates. Each partner gets its own order |
| 5.4 | Community store: grocery, clothes and sanskar kits | 👀 | Order from a partner and pay the partner directly. The welfare share is counted on finished orders |
| 5.5 | Pilgrimage registration | 👀 | Travellers, boarding point and emergency contact. The fare is asked for only after the samiti confirms the seats |
| 5.6 | Election nominations, candidate list and fees | 👀 | Proposer and seconder from two other families, scrutiny, withdrawal, voter list in Excel, and results from paper voting |
| 5.7 | Online voting, only after an independent security audit | 🔨 | Practice version only. It cannot run once the website has a public address. Real use needs an independent security audit |
| 5.8 | Mobile app, if still needed | 👀 | The website can be added to a phone's home screen. No Play Store or App Store app has been made |

## Needed from the client

| Item | Needed for | Status |
|---|---|---|
| Original logo file and high-resolution photos | Phase 1 | ⛔ Small WhatsApp copies received |
| Name of the sant in white, and the name and post of the person whose photo is on the About page | Phase 1 | ⛔ |
| History, biographies and committee names | Phase 1 | ⛔ |
| Domain name, email and registration number | Phase 1 | ⛔ |
| Hindi only, or Hindi and English | Phase 1 | ✅ Both |
| Confirm "Requirement" button means recruitment | Phase 1 | ⛔ |
| SMS sender (DLT) registration in the samiti's name | Phase 2 | ⛔ |
| Who approves members at each level | Phase 2 | ⛔ Built as: district recommends, state or national approves. Samiti to confirm and give names |
| Confirm matrimonial contact is shared only after both families agree | Phase 3 | ⛔ Built this way. Samiti to confirm |
| Who approves matrimonial profiles and scholarships | Phase 3 | ⛔ Built as: district, state or national login, each for its own area |
| Confirm only families with a checked profile of their own can see other profiles | Phase 3 | ⛔ Built this way |
| SMS, WhatsApp and email provider account | Phase 3 | ⛔ |
| Registration fee for matrimonial and parichay sammelan | Phase 4 | ⛔ |
| Trust bank account, PAN and 80G status, with wording checked by the samiti's accountant | Phase 4 | ⛔ |
| Razorpay account in the samiti's name, with its keys | Phase 4 | ⛔ |
| Confirm ceremony rates and kit prices | Phase 4 | ⛔ Entered from the client's sheet, hidden until confirmed |
| Membership fee: every year or once only? | Phase 4 | ⛔ Built as every financial year |
| Who bears the cost of a free ceremony? | Phase 4 | ⛔ Built as: the welfare fund pays the acharya's 80%, travel and kit |
| Approve the refund rules | Phase 4 | ⛔ Draft on the refund page |
| List of acharyas; list of halls and hostels with rent and rules | Phase 4 | ⛔ |
| Last audited reports (PDF) | Phase 4 | ⛔ |
| Approve the partner MOU and partner rules | Phase 5 | ⛔ Draft from the client's sheet |
| Lowest discount, welfare share and yearly partner fee | Phase 5 | ⛔ Built with 15%, 2% and no fee; the main admin can change them |
| Can a person from outside the community be a partner? | Phase 5 | ⛔ Built as: only verified families can apply online |
| Approve the election rules: who may vote, proposer and seconder, dates and fee | Phase 5 | ⛔ Built as: checked adults of verified families in the area |
| Choose and pay an independent security auditor, if online voting is wanted | Phase 5 | ⛔ |
