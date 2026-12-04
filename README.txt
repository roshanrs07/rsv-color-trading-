RS COLOR TRADING — VERSION 2.0 STARTER

Included:
- Responsive black/green/white user interface
- Server-side user signup/login (bcrypt password hashing)
- Separate admin login configured through environment variables
- SQLite database for accounts, demo points and activity history
- Server-side demo color rounds and points validation
- Admin user list (read-only)

Run locally:
1. Install Node.js 20 or later.
2. Extract this ZIP and open a terminal in the project folder.
3. Run: npm install
4. Set environment variables shown in .env.example.
   ADMIN_PASSWORD must be at least 12 characters.
   SESSION_SECRET must be at least 32 random characters.
   On Windows PowerShell, for example:
     $env:ADMIN_EMAIL="admin@example.com"
     $env:ADMIN_PASSWORD="use-a-long-unique-password"
     $env:SESSION_SECRET="use-at-least-32-random-characters-here"
5. Run: npm start
6. Open http://localhost:3000 in Chrome.

IMPORTANT:
This is a development starter, not a production-ready money app.
It has no deposits, withdrawals, cash prizes, payment integration or real-money wagering.
Demo points have no cash value. The demo result is randomly generated for practice.

Before any public deployment:
- Use HTTPS and secure production session settings.
- Replace the default in-memory session store with a persistent session store.
- Add CSRF protection, login rate limiting, email verification, password reset,
  stronger input validation, security headers, backups and monitoring.
- Keep secrets in the hosting provider's secret manager, never in source control.
- Add formal privacy/terms documents and independent security testing.
- Obtain qualified Indian legal/regulatory advice before considering any real-money
  gaming, deposits, withdrawals, prizes or payment services. Do not enable these
  features without confirming legality and required licences/approvals.


PWA / INSTALL SUPPORT (V2.1):
- Added manifest.webmanifest, service worker and app icon.
- After deploying to an HTTPS domain, open the site in Chrome.
- Android: Chrome menu > Install app (or Add to Home screen, depending on device).
- Desktop Chrome: use the Install icon in the address bar or menu > Install RS Color Trading.
- PWA install requires HTTPS (localhost is also supported for local testing).
- The service worker caches the app shell; authenticated API operations still need a live server connection.
