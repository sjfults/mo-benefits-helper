# Turn on Google Drive backup

Google Drive backup is optional. It is free, and it needs a Google Cloud OAuth
client ID, which takes about 15 minutes to set up. Until `googleClientId` is set
in `public/js/config.js`, the Drive buttons stay hidden. Backup files and restoring them
work without it.

## What it stores

- One file, `mo-benefits-helper-backup.json`, in the **app data folder** of the
  person's own Google Drive (scope `drive.appdata`). It doesn't appear in their
  Drive file list, and the app can't see any of their other files.
- That file is encrypted in the browser with the person's passcode
  (AES-256-GCM, PBKDF2-SHA256 with 600,000 iterations) before it is uploaded.
  Google, and anyone who runs this site, sees only ciphertext.
- There is no server and no database, so the nonprofit never holds anyone's
  data.
- People can remove the backup with "Stop and delete the Drive backup" in the app,
  or in Google Drive under Settings > Manage apps.

## Setup steps

1. Host the site on HTTPS first (this project uses https://mo-benefits-helper.s-j-fults.workers.dev), so you know its
   address, such as `https://benefits.example.org`.
2. Go to https://console.cloud.google.com/ and create a project, for example
   "MO Benefits Helper".
3. **APIs & Services > Library**: enable **Google Drive API**.
4. **Google Auth Platform > Branding** (called "OAuth consent screen" in older
   versions of the console): choose **External**, then fill in the app name,
   support email, logo (optional), and links to the home page and privacy policy.
5. **Data Access**: add the scope `https://www.googleapis.com/auth/drive.appdata`.
   Google lists it as non-sensitive, so the app doesn't need a security assessment.
6. **Audience**: while testing, add the Google accounts of your testers. When
   you're ready, press **Publish app**. With only non-sensitive scopes, Google
   checks the branding (homepage, privacy policy, domain ownership through
   Search Console). It doesn't require the paid security review.
7. **Clients > Create client**: choose **Web application**. Under **Authorized
   JavaScript origins**, add your site's address (and `http://localhost:8000`
   for local testing). No redirect URIs are needed.
8. Copy the client ID (it ends in `.apps.googleusercontent.com`) into
   `public/js/config.js`:
   ```js
   window.APP_CONFIG = { googleClientId: '1234-abc.apps.googleusercontent.com' };
   ```
   A client ID is not a secret, so it is safe to commit.

## Limits and tradeoffs

- People need a Google account. Most Android phone owners already have one.
- A backup is only as strong as the passcode. The app requires 8 or more
  characters and suggests a short sentence.
- The app backs up 20 seconds after each change while the person is signed in.
  Google sign-in lasts about an hour. After that, the next "Back up now" signs
  them in again.
- If a forgotten passcode is lost, the backup cannot be opened by anyone.
- Google Drive is not a HIPAA business associate for personal accounts. Because
  only encrypted data is uploaded, this matters less, but tell your legal
  advisor how it works.
