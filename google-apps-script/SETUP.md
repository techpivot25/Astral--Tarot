# Google Sheets & Email Setup Guide for Astral Chatbot Leads

Follow these steps under your **`astraltarot24@gmail.com`** Google account to receive instant lead emails and append every submission to Google Sheets:

1. **Create the Google Sheet**
   - Sign in to Google Sheets as `astraltarot24@gmail.com`.
   - Create a new spreadsheet named **`AstralTarot24_Leads`**.

2. **Add the Apps Script**
   - In the spreadsheet, click **Extensions → Apps Script**.
   - Replace the default `Code.gs` contents with the code in `google-apps-script/AstralLeadsWebhook.gs`.
   - Click **Save**.

3. **Deploy as a Web App**
   - Click **Deploy → New deployment**.
   - Click the gear icon next to _Select type_ and choose **Web app**.
   - Set:
     - **Execute as:** `Me (astraltarot24@gmail.com)`
     - **Who has access:** `Anyone`
   - Click **Deploy** and authorize permissions when prompted.
   - Copy the generated **Web app URL** (`https://script.google.com/macros/s/.../exec`).

4. **Connect to Your App**
   - Open **Settings → Secrets** in AI Studio and add:
     - `ASTRAL_LEADS_WEBHOOK_URL` = your copied `https://script.google.com/macros/s/.../exec` URL
     - `ASTRAL_LEAD_EMAIL` = `astraltarot24@gmail.com` (default)
   - _(Optional)_ If you also want standalone transactional email delivery via Resend independently of Google Apps Script, add `RESEND_API_KEY` and `ASTRAL_EMAIL_FROM`.

Every submission from the **Website Contact Form** or the **Astral** chatbot will automatically:

- Log to your `AstralTarot24_Leads` Google Sheet (`Timestamp | Name | Zodiac Sign / Reading | Mobile Number | City / Slot | Email ID | Question 1 | Question 2 | Status`).
- Email `astraltarot24@gmail.com` (`New Website Enquiry - ...` or `New Tarot Reading Lead - ...`).
- Save to your website's Admin Enquiries dashboard (`/admin/enquiries`).
