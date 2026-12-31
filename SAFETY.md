# Safety notes

## Do this now
1. Copy `backup-key.txt` to two safe places away from this computer, such as a USB drive and a password manager. **Without this file no backup can ever be opened.**
2. Copy `.env` to the same places. It holds the passwords the website needs to start.
3. Never send either file by WhatsApp or email.

## Backups
- One backup is made every day after 2 am. If the computer was off, it is made when Docker starts again.
- Files are in the `backups` folder, encrypted, and kept for 30 days.
- The main admin sees the last backup time in the admin panel, and a red warning if there has been none for 36 hours.
- **The backups are on the same disk as the website.** To protect against a broken or stolen computer, set `BACKUP_DIR` in `.env` to another disk or a cloud-synced folder, then run `docker compose up -d`.

| Double-click | What it does |
|---|---|
| `backup-now.cmd` | Makes a backup now |
| `check-backup.cmd` | Proves that the newest backup opens. Do this once a month |
| `restore-backup.cmd` | Replaces the website's data with a backup. The present data is kept in a spare database |

## Before the website goes public
- [ ] Put an HTTPS proxy, such as Caddy, in front of the website. It must set `X-Forwarded-For` and `X-Forwarded-Proto` itself. Port 3000 must stay closed to the internet.
- [ ] Set `SITE_URL` in `.env`.
- [ ] Choose a new long `ADMIN_PASSWORD` that nobody has used while testing.
- [ ] Take `backup-key.txt` off the live server and keep it only in the safe places. Checking or restoring needs it back for a few minutes.
- [ ] Send backups to a second place with `BACKUP_DIR`, and run `check-backup.cmd` once.
- [ ] Get the samiti's approval for the privacy and consent wording, including consent for children's details.
- [ ] Run `demo/remove-demo.cmd`, then delete the `PAY_DEMO` and `VOTE_DEMO` lines from `.env`.
- [ ] Online payment: put the samiti's own Razorpay keys in `.env` (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`). In Razorpay add the webhook `https://your-address/api/pay/webhook` with the events `payment_link.paid`, `refund.processed` and `refund.failed`. Try test keys first, then pay and refund a small real amount before opening it to people.
- [ ] Set fees and rates and switch services on in the admin: "भुगतान और हिसाब", then "शुल्क और सेटिंग".
- [ ] Update and rebuild once a month: `docker compose build --pull`, then `docker compose up -d`.

## Online voting
Online voting is for practice only. It stops by itself once `SITE_URL` is set. Use paper ballots for a real election and type the result in the admin.

An independent auditor must check at least these points before anyone removes that lock (`web/lib/voting.ts`):
- Someone with full access to the database or its backups may be able to link a vote to a voter, because both are saved in the same step.
- The person who downloads the code list sees every code and could vote with one.
- A voter's own phone, and anyone standing beside the voter, is outside our control.
- One server and one administrator hold everything. There is no independent record to recount from.

## If something goes wrong
- **The website is very slow or stops saving:** check the free space on the C: drive first. Docker keeps the database there. Keep at least 10 GB free.
- **A staff phone is lost or someone leaves:** main admin, "समिति के लॉगिन" tab, turn off that login. It logs them out at once.
- **The main password may be known to someone:** change `ADMIN_PASSWORD` in `.env` and run `docker compose up -d`. Every main admin session ends.
- **A downloaded list has leaked:** the "रिपोर्ट" tab shows who took which list and when.
- **A payment is missing:** open it under "भुगतान और हिसाब" and ask the payment company again. A payment is never deleted; a wrong receipt is corrected with a refund.
- **A payment key may be known to someone:** make new keys in Razorpay, change them in `.env` and run `docker compose up -d`.
