import { Pool } from "pg";

export const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, connectionTimeoutMillis: 3000 });

// An idle connection dropping is normal (e.g. a database restart); log only the message.
db.on("error", (e) => console.error("database connection lost:", e.message));

// Add new steps at the end; never edit one that has already run.
const MIGRATIONS = [
  `create table contact_message (
     id bigint generated always as identity primary key,
     ref text not null unique,
     created_at timestamptz not null default now(),
     reason text not null check (reason in ('satsang','darbar','programme','complaint','other')),
     name text not null,
     phone text not null,
     place text not null,
     event_date date,
     message text not null,
     lang text not null
   )`,
  `alter table contact_message add column handled boolean not null default false;
   create table photo (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(),
     bytes bytea not null, width int not null, height int not null,
     caption_hi text not null default '', caption_en text not null default '', link text not null default '', gallery boolean not null default false);
   create table post (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(),
     kind text not null check (kind in ('news','event')), title_hi text not null, title_en text not null default '',
     body_hi text not null default '', body_en text not null default '', day date not null,
     place_hi text not null default '', place_en text not null default '',
     photo_id bigint references photo (id) on delete set null, published boolean not null default true);
   create index post_day on post (kind, day);
   create table bearer (
     id bigint generated always as identity primary key, level text not null check (level in ('national','state','district','youth-women')),
     area_hi text not null default '', area_en text not null default '', name_hi text not null, name_en text not null default '',
     post_hi text not null, post_en text not null default '', phone text not null default '', sort int not null default 0,
     photo_id bigint references photo (id) on delete set null);
   create table doc (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(),
     kind text not null check (kind in ('bye-laws','magazine')), title_hi text not null, title_en text not null default '', bytes bytea not null);
   create table page_text (slug text primary key, hi text not null, en text not null default '', updated_at timestamptz not null default now());
   create table application (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(),
     name text not null, phone text not null, place text not null, education text not null, skills text not null default '',
     experience text not null default '', lang text not null, handled boolean not null default false)`,
  `create table staff (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(), name text not null, phone text not null unique,
     role text not null check (role in ('national','state','district','ward')), state text not null default '', district text not null default '', area text not null default '',
     password_hash text not null, must_change boolean not null default true, active boolean not null default true);
   create table family (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
     status text not null default 'pending' check (status in ('pending','recommended','approved','returned')), changed boolean not null default false, note text not null default '',
     father text not null, gotra text not null, native text not null, address text not null, city text not null, state text not null, district text not null, pincode text not null, house text not null,
     phone text constraint family_phone_key unique, email text not null, outstation text not null, donate boolean not null, show_phone boolean not null,
     password_hash text, reset_hash text, reset_until timestamptz, entered_by bigint references staff (id), offline boolean not null default false, lang text not null, consent_at timestamptz not null default now());
   create index family_area on family (status, state, district);
   create table family_member (
     id bigint generated always as identity primary key, family_id bigint not null references family (id) on delete cascade, name text not null, relation text not null, gender text not null, dob date not null,
     marital text not null, education text not null, kind text not null, detail jsonb not null default '{}', blood text not null, phone text not null);
   create index member_family on family_member (family_id);
   create table family_log (
     id bigint generated always as identity primary key, family_id bigint not null references family (id) on delete cascade, at timestamptz not null default now(), actor text not null, action text not null, note text not null default '');
   create index log_family on family_log (family_id);
   create table session (
     token_hash text primary key, staff_id bigint references staff (id) on delete cascade, family_id bigint references family (id) on delete cascade, expires_at timestamptz not null, check (num_nonnulls(staff_id, family_id) = 1))`,
  // seen: the office has checked this person. Someone added later to a verified family stays out of the directory until then.
  `alter table family_member add column seen boolean not null default false;
   update family_member m set seen = true from family f where f.id = m.family_id and f.status = 'approved' and not f.changed`,
  // Random code inside each card's QR; it cannot be guessed from a name or number.
  `alter table family_member add column card_token uuid not null default gen_random_uuid() unique`,
  // shown: the copy the public page uses, taken when the office approves.
  `create table temple (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
     status text not null default 'pending' check (status in ('pending','recommended','approved','returned')), changed boolean not null default false, note text not null default '',
     kind text not null check (kind in ('temple','guru-ghar','office')), name text not null, address text not null, city text not null, state text not null, district text not null, pincode text not null,
     phone text not null constraint temple_phone_key unique, email text not null, contact text not null, contact_post text not null, timings text not null, programmes text not null,
     show_names boolean not null, show_phone boolean not null, holders jsonb not null, shown jsonb,
     password_hash text, reset_hash text, reset_until timestamptz, entered_by bigint references staff (id), offline boolean not null default false, lang text not null, consent_at timestamptz not null default now());
   create index temple_area on temple (status, state, district);
   create table temple_log (
     id bigint generated always as identity primary key, temple_id bigint not null references temple (id) on delete cascade, at timestamptz not null default now(), actor text not null, action text not null, note text not null default '');
   create index log_temple on temple_log (temple_id);
   alter table session add column temple_id bigint references temple (id) on delete cascade;
   alter table session drop constraint session_check;
   alter table session add constraint session_one_owner check (num_nonnulls(staff_id, family_id, temple_id) = 1)`,
  // Who took which report. The name is kept even if the login is later removed.
  `create table report_log (
     id bigint generated always as identity primary key, at timestamptz not null default now(), staff_id bigint references staff (id) on delete set null, actor text not null, what text not null, how text not null, count int not null)`,
  // Written by the backup service, so the admin can see that backups are running.
  `create table backup_log (id bigint generated always as identity primary key, at timestamptz not null default now(), file text not null, bytes bigint not null)`,
  // Things a verified family puts forward: a matrimonial profile, a job, a business or a scholarship request.
  // checked_at: the office has seen the proof of age and identity, which is then deleted.
  `create table listing (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
     kind text not null check (kind in ('match','job','business','scholarship')), family_id bigint not null references family (id) on delete cascade, member_id bigint references family_member (id) on delete cascade,
     status text not null default 'draft' check (status in ('draft','pending','approved','returned')), closed boolean not null default false, note text not null default '', data jsonb not null,
     checked_at timestamptz, consent_at timestamptz not null default now(), check ((kind in ('match','scholarship')) = (member_id is not null)));
   create unique index one_match_each on listing (member_id) where kind = 'match';
   create index listing_queue on listing (kind, status);
   create index listing_family on listing (family_id);
   create table listing_file (
     id bigint generated always as identity primary key, listing_id bigint not null references listing (id) on delete cascade, slot text not null, mime text not null, bytes bytea not null, unique (listing_id, slot));
   create table listing_log (
     id bigint generated always as identity primary key, listing_id bigint not null references listing (id) on delete cascade, at timestamptz not null default now(), actor text not null, action text not null, note text not null default '');
   create index log_listing on listing_log (listing_id);
   create table interest (
     id bigint generated always as identity primary key, from_id bigint not null references listing (id) on delete cascade, to_id bigint not null references listing (id) on delete cascade,
     status text not null default 'sent' check (status in ('sent','accepted','closed')), closed_by bigint, created_at timestamptz not null default now(), answered_at timestamptz, check (from_id <> to_id));
   create unique index one_interest_per_pair on interest (least(from_id, to_id), greatest(from_id, to_id));
   create table job_apply (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(), listing_id bigint not null references listing (id) on delete cascade, member_id bigint not null references family_member (id) on delete cascade,
     phone text not null, message text not null, unique (listing_id, member_id))`,
  // Event registration. seats: people for a pass or an introduction meet, couples for a mass wedding.
  `alter table post drop constraint post_kind_check;
   alter table post add constraint post_kind_check check (kind in ('news','event','story','achiever'));
   alter table post add column reg text not null default '' check (reg in ('','pass','meet','wedding')), add column seats int, add column reg_until date;
   create table event_entry (
     id bigint generated always as identity primary key, post_id bigint not null references post (id) on delete cascade, ref text not null unique, token uuid not null default gen_random_uuid() unique, created_at timestamptz not null default now(),
     name text not null, phone text not null, people int not null, data jsonb not null, status text not null check (status in ('ok','waiting','refused','cancelled')), note text not null default '', came_at timestamptz, came_by text, lang text not null);
   create unique index one_entry_each on event_entry (post_id, phone, lower(name)) where status <> 'cancelled';
   create table notice (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(), staff_id bigint references staff (id) on delete set null, actor text not null, kind text not null check (kind in ('info','event','condolence')),
     title text not null, body text not null, state text not null default '', district text not null default '', until date not null)`,
  // Phase 4: money. All amounts are whole rupees. A payment row is never deleted by the website, so the accounts always add up.
  // item: the booking, entry, profile or family being paid for. It is not a foreign key because a receipt must outlive the record it was for.
  // test: made with the practice gateway or test keys. These have their own receipt series and are left out of every total.
  `create table setting (key text primary key, value jsonb not null, updated_at timestamptz not null default now(), actor text not null);
   create table payment (
     id bigint generated always as identity primary key, token uuid not null default gen_random_uuid() unique, created_at timestamptz not null default now(),
     purpose text not null check (purpose in ('donation','membership','match','wedding','sanskar','hall')), item bigint, about text not null default '',
     family_id bigint references family (id) on delete set null, name text not null, phone text not null, email text not null default '', place text not null default '', pan text not null default '',
     amount int not null check (amount > 0), lines jsonb not null, status text not null default 'created' check (status in ('created','paid','expired')), test boolean not null default false,
     how text not null check (how in ('online','cash','upi','bank','cheque')), method text not null default '', reference text not null default '', link_id text unique, link_url text, gateway_id text unique,
     paid_at timestamptz, receipt_year text, receipt_no int, staff_id bigint references staff (id) on delete set null, taken_by text not null default '', lang text not null,
     unique (receipt_year, receipt_no, test), check ((status = 'paid') = (receipt_no is not null)), check ((status = 'paid') = (paid_at is not null)));
   create unique index one_open_payment on payment (purpose, item, about) where status = 'created' and item is not null;
   create index payment_item on payment (purpose, item);
   create index payment_family on payment (family_id);
   create index payment_paid on payment (paid_at) where status = 'paid';
   create table receipt_counter (year text not null, test boolean not null, last int not null, primary key (year, test));
   create table refund (
     id bigint generated always as identity primary key, payment_id bigint not null references payment (id), at timestamptz not null default now(), amount int not null check (amount > 0), reason text not null, how text not null, reference text not null default '',
     status text not null check (status in ('sent','done','failed')), done_at timestamptz, key uuid not null unique, gateway_id text unique, actor text not null, note text not null default '');
   create index refund_payment on refund (payment_id);
   create table money_log (id bigint generated always as identity primary key, at timestamptz not null default now(), payment_id bigint references payment (id) on delete cascade, actor text not null, action text not null, note text not null default '');
   alter table listing add column fee_free boolean not null default false;
   alter table event_entry add column fee_free boolean not null default false;
   alter table doc drop constraint doc_kind_check;
   alter table doc add constraint doc_kind_check check (kind in ('bye-laws','magazine','audit'))`,
  // Ceremonies. The rates are the samiti's own rate card; a booking keeps the rate of the day it was made.
  `create table service (
     id text primary key, sort int not null, name_hi text not null, name_en text not null, time_hi text not null, time_en text not null, dakshina int not null check (dakshina >= 0), kit int not null check (kit >= 0),
     kit_hi text not null default '', kit_en text not null default '', cert text not null default '' check (cert in ('','marriage','naming')), free_ok boolean not null default false, bookable boolean not null default true);
   create table acharya (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(), name text not null, phone text not null unique, city text not null, state text not null, district text not null, note text not null default '', active boolean not null default true, entered_by bigint);
   create table payout (id bigint generated always as identity primary key, at timestamptz not null default now(), acharya_id bigint not null references acharya (id), amount int not null check (amount > 0), reference text not null, actor text not null);
   create table sanskar (
     id bigint generated always as identity primary key, ref text not null unique, token uuid not null default gen_random_uuid() unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
     service_id text not null references service (id), family_id bigint references family (id) on delete set null, name text not null, phone text not null, day date not null, time text not null, address text not null, city text not null, state text not null, district text not null,
     words text not null default '', dakshina int not null, kit int not null, free text not null default '' check (free in ('','asked','yes','no')), free_why text not null default '', income text not null default '',
     status text not null default 'new' check (status in ('new','confirmed','done','cancelled')), note text not null default '', acharya_id bigint references acharya (id), km int not null default 0 check (km >= 0), travel int not null default 0 check (travel >= 0),
     payout_id bigint references payout (id), entered_by bigint, lang text not null, check (travel = 0 or km > 10));
   create index sanskar_queue on sanskar (status, day);
   create index sanskar_acharya on sanskar (acharya_id);
   create table sanskar_log (id bigint generated always as identity primary key, sanskar_id bigint not null references sanskar (id) on delete cascade, at timestamptz not null default now(), actor text not null, action text not null, note text not null default '');
   create table certificate (
     id bigint generated always as identity primary key, no text not null unique, token uuid not null default gen_random_uuid() unique, at timestamptz not null default now(), kind text not null check (kind in ('marriage','naming')),
     sanskar_id bigint not null references sanskar (id) on delete cascade, data jsonb not null, actor text not null, withdrawn boolean not null default false);
   create unique index one_live_certificate on certificate (sanskar_id) where not withdrawn;
   insert into service (id, sort, name_hi, name_en, time_hi, time_en, dakshina, kit, cert, free_ok, bookable) values
     ('kundli', 1, 'कुण्डली निर्माण एवं मुहूर्त', 'Kundli and auspicious time', '24 घंटे में, डिजिटल और प्रिंट', 'Within 24 hours, digital and printed', 251, 0, '', false, true),
     ('godh', 2, 'गोद भराई', 'Godh bharai', '1 से 1.5 घंटे', '1 to 1.5 hours', 501, 450, '', false, true),
     ('naming', 3, 'नामकरण संस्कार', 'Naming ceremony', '1 से 1.5 घंटे', '1 to 1.5 hours', 501, 450, 'naming', false, true),
     ('satsang', 4, 'सत्संग, भजन एवं गृह प्रवेश', 'Satsang, bhajan and house-warming', '2 से 3 घंटे', '2 to 3 hours', 1100, 600, '', false, true),
     ('marriage', 5, 'विवाह संस्कार', 'Wedding ceremony', '3 से 4 घंटे', '3 to 4 hours', 2100, 1500, 'marriage', true, true),
     ('mass', 6, 'सामूहिक विवाह (प्रति जोड़ा)', 'Mass wedding (each couple)', '3 से 4 घंटे', '3 to 4 hours', 501, 700, '', true, false),
     ('last', 7, 'अंतिम संस्कार एवं मोक्ष', 'Last rites', 'अंतिम यात्रा से शांति पाठ तक', 'From the last journey to the prayer meeting', 1100, 1200, '', true, true);
   update service set kit_hi = 'गुरु रविदास जी का चित्र (फ्रेम सहित), पीला या सफेद सूती वस्त्र, कलावा, नारियल और आम के पत्ते
हल्दी, कुमकुम, अक्षत, चंदन, गुलाब जल और पंचमेवा
देसी घी 100 ग्राम, हवन सामग्री 250 ग्राम, कपूर, अगरबत्ती, मिट्टी के दीपक और रूई की बत्ती', kit_en = 'Framed picture of Guru Ravidas Ji, yellow or white cotton cloth, kalava, coconut and mango leaves
Turmeric, kumkum, rice, sandalwood, rose water and five dry fruits
100 g ghee, 250 g havan mixture, camphor, incense, clay lamps and cotton wicks' where id in ('godh','naming');
   update service set kit_hi = 'गुरु रविदास जी का चित्र, 2 कलश, 2 नारियल, हल्दी की गांठें, सुपारी, रोली, चंदन, अक्षत 1 किलो और कलावा
देसी घी 500 ग्राम, हवन सामग्री 1 किलो, आम की लकड़ी 2 किलो, कपूर और गुग्गल
पगड़ी और चुनरी, सात वचन के आसन और सुपारी, सिंदूर, दोना-पत्तल और विवाह प्रमाण पत्र', kit_en = 'Picture of Guru Ravidas Ji, 2 kalash, 2 coconuts, turmeric roots, betel nuts, roli, sandalwood, 1 kg rice and kalava
500 g ghee, 1 kg havan mixture, 2 kg mango wood, camphor and guggal
Turban and chunri, seats and betel nuts for the seven vows, sindoor, leaf plates and the wedding certificate' where id = 'marriage';
   update service set kit_hi = 'अर्थी के लिए बांस और रस्सी, सफेद कफन 2 टुकड़े, चटाई, अस्थि कलश और वस्त्र
देसी घी 250 ग्राम, चंदन चूरा, कपूर, लोबान, गंगाजल 500 मिली, काले तिल, जौ और शांति हवन सामग्री
गुरु वाणी पाठ पुस्तिका और पुष्प माला', kit_en = 'Bamboo and rope for the bier, 2 white shrouds, mat, urn for the ashes and cloth
250 g ghee, sandalwood powder, camphor, loban, 500 ml Ganga water, black sesame, barley and havan mixture for the prayer
Book of readings from Guru Ji and a garland' where id = 'last'`,
  // Halls and hostels. Two confirmed bookings of one hall can never share a day: the database itself refuses it.
  `create table hall (
     id bigint generated always as identity primary key, kind text not null check (kind in ('hall','hostel')), name_hi text not null, name_en text not null default '', address text not null, city text not null, state text not null, district text not null, phone text not null default '',
     about_hi text not null default '', about_en text not null default '', rules_hi text not null default '', rules_en text not null default '', places int, rent int not null default 0 check (rent >= 0), open boolean not null default false,
     photo_id bigint references photo (id) on delete set null, entered_by bigint);
   create table hall_booking (
     id bigint generated always as identity primary key, ref text not null unique, token uuid not null default gen_random_uuid() unique, created_at timestamptz not null default now(), hall_id bigint not null references hall (id) on delete cascade, family_id bigint references family (id) on delete set null,
     name text not null, phone text not null, day_from date not null, day_to date not null, purpose text not null, people int not null default 0, words text not null default '', rent int not null check (rent >= 0), closed boolean not null default false,
     status text not null default 'new' check (status in ('new','confirmed','refused','cancelled')), note text not null default '', actor text not null default '', lang text not null, check (day_to >= day_from),
     constraint hall_free exclude using gist (int8range(hall_id, hall_id, '[]') with &&, daterange(day_from, day_to, '[]') with &&) where (status = 'confirmed'));
   create index hall_booking_hall on hall_booking (hall_id, status);
   create table hostel_apply (
     id bigint generated always as identity primary key, ref text not null unique, token uuid not null default gen_random_uuid() unique, created_at timestamptz not null default now(), hall_id bigint not null references hall (id) on delete cascade, family_id bigint references family (id) on delete set null,
     name text not null, phone text not null, data jsonb not null, status text not null default 'new' check (status in ('new','approved','refused','cancelled')), note text not null default '', actor text not null default '', lang text not null);
   create index hostel_apply_hall on hostel_apply (hall_id, status)`,
  // Phase 5: partner businesses, their rate cards, orders and wedding packages.
  // A partner is a listing with its papers. The row in partner is made when the samiti first accepts it, and holds what only the samiti decides.
  `alter table listing drop constraint listing_kind_check;
   alter table listing add constraint listing_kind_check check (kind in ('match','job','business','scholarship','partner'));
   alter table payment drop constraint payment_purpose_check;
   alter table payment add constraint payment_purpose_check check (purpose in ('donation','membership','match','wedding','sanskar','hall','yatra','affiliation','share','election'));
   create table partner (
     listing_id bigint primary key references listing (id) on delete cascade, since timestamptz not null default now(), badge_until date, badge_note text not null default '', barred boolean not null default false, barred_why text not null default '');
   create function drop_photo() returns trigger language plpgsql as 'begin delete from photo where id = old.photo_id and not gallery; return null; end';
   create table item (
     id bigint generated always as identity primary key, created_at timestamptz not null default now(), listing_id bigint not null references listing (id) on delete cascade, name_hi text not null, name_en text not null default '', unit text not null,
     market int not null check (market > 0), price int not null check (price > 0), next_market int check (next_market > 0), next_price int check (next_price > 0), status text not null default 'new' check (status in ('new','approved','returned')), note text not null default '',
     available boolean not null default true, photo_id bigint references photo (id) on delete set null, check (price < market), check (next_price < next_market), check ((next_price is null) = (next_market is null)));
   create index item_listing on item (listing_id);
   create index item_queue on item (status);
   create trigger item_photo after delete on item for each row execute function drop_photo();
   create table package (
     id bigint generated always as identity primary key, name_hi text not null, name_en text not null default '', state text not null, district text not null, guests int not null check (guests > 0), max_guests int not null, body_hi text not null default '', body_en text not null default '',
     open boolean not null default false, photo_id bigint references photo (id) on delete set null, entered_by bigint, check (max_guests >= guests));
   create trigger package_photo after delete on package for each row execute function drop_photo();
   create table package_item (package_id bigint not null references package (id) on delete cascade, item_id bigint not null references item (id) on delete cascade, qty int not null check (qty > 0), per_guest boolean not null default false, primary key (package_id, item_id));
   create table trade_order (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(), listing_id bigint references listing (id) on delete set null, partner text not null, family_id bigint references family (id) on delete set null,
     bundle uuid, package text not null default '', name text not null, phone text not null, address text not null, city text not null, day date not null, words text not null default '', lines jsonb not null, total int not null check (total > 0),
     status text not null default 'new' check (status in ('new','accepted','done','refused','cancelled')), note text not null default '', done_at timestamptz, share int not null default 0 check (share >= 0), lang text not null,
     stars int check (stars between 1 and 5), review text not null default '', complaint text not null default '', cstate text not null default '' check (cstate in ('','open','upheld','dismissed')), canswer text not null default '');
   create index order_listing on trade_order (listing_id, status);
   create index order_family on trade_order (family_id);
   create index order_complaint on trade_order (cstate) where cstate = 'open'`,
  // Group journeys use the event forms. fare: rupees for one traveller.
  `alter table post drop constraint post_reg_check;
   alter table post add constraint post_reg_check check (reg in ('','pass','meet','wedding','yatra'));
   alter table post add column day_to date, add column fare int not null default 0 check (fare >= 0)`,
  // Elections. A person stands for one post only. Votes counted by hand are typed in; the practice vote fills the same columns.
  // voter keeps who was given a code and whether it was used. ballot keeps the choices, with no name, code or time.
  `create table election (
     id bigint generated always as identity primary key, title_hi text not null, title_en text not null default '', level text not null check (level in ('national','state','district')), state text not null default '', district text not null default '',
     body_hi text not null default '', body_en text not null default '', nom_from date not null, nom_to date not null, withdraw_to date not null, poll_day date not null, place_hi text not null default '', place_en text not null default '', fee int not null default 0 check (fee >= 0),
     published boolean not null default false, online boolean not null default false, from_hour int not null default 8 check (from_hour between 0 and 23), to_hour int not null default 17 check (to_hour between 1 and 24), result_at timestamptz,
     check (nom_from <= nom_to and nom_to <= withdraw_to and withdraw_to < poll_day and from_hour < to_hour));
   create table election_post (id bigint generated always as identity primary key, election_id bigint not null references election (id) on delete cascade, sort int not null, name_hi text not null, name_en text not null default '', seats int not null default 1 check (seats between 1 and 50), nota int);
   create table candidate (
     id bigint generated always as identity primary key, ref text not null unique, created_at timestamptz not null default now(), election_id bigint not null references election (id) on delete cascade, post_id bigint not null references election_post (id) on delete cascade,
     family_id bigint references family (id) on delete set null, member_id bigint references family_member (id) on delete set null, name text not null, city text not null, phone text not null, data jsonb not null, proposer bigint references family (id) on delete set null, seconder bigint references family (id) on delete set null,
     status text not null default 'new' check (status in ('new','accepted','refused','withdrawn')), note text not null default '', actor text not null default '', photo_id bigint references photo (id) on delete set null, votes int check (votes >= 0), won boolean not null default false);
   create unique index one_candidacy on candidate (election_id, member_id) where status in ('new','accepted');
   create trigger candidate_photo after delete on candidate for each row execute function drop_photo();
   create table election_log (id bigint generated always as identity primary key, election_id bigint not null references election (id) on delete cascade, at timestamptz not null default now(), actor text not null, action text not null, note text not null default '');
   create table voter (election_id bigint not null references election (id) on delete cascade, member_id bigint not null references family_member (id) on delete cascade, code_hash text not null, voted boolean not null default false, primary key (election_id, member_id), unique (election_id, code_hash));
   create table ballot (id uuid primary key default gen_random_uuid(), election_id bigint not null references election (id) on delete cascade, post_id bigint not null references election_post (id) on delete cascade, candidate_id bigint references candidate (id));
   create index ballot_election on ballot (election_id)`,
];

export async function migrate() {
  const c = await db.connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(4170)");
    await c.query("create table if not exists schema_version (version int primary key, applied_at timestamptz not null default now())");
    const { rows } = await c.query("select coalesce(max(version), 0) as v from schema_version");
    for (let n = rows[0].v; n < MIGRATIONS.length; n++) {
      await c.query(MIGRATIONS[n]);
      await c.query("insert into schema_version (version) values ($1)", [n + 1]);
    }
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
