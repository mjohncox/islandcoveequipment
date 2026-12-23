# Native Lead Form — 3-Minute Google Apps Script Setup

This replaces JotForm with a zero-cost, spam-filtered native form that logs every lead into Google Sheets and emails `island.cove.equipment@gmail.com` (with Reply-To set to the customer's email).

## Deploy Steps

1. Sign in to Google Drive as `island.cove.equipment@gmail.com` and create a new Google Sheet named **Website Leads**.
2. In the Sheet, open **Extensions -> Apps Script**.
3. Delete any starter code in `Code.gs`, paste the contents of `apps-script/Code.gs`, and click **Save**.
4. Click **Deploy -> New deployment**:
   - Type: **Web app**
   - Description: `Island Cove Website Lead Form`
   - Execute as: **Me (`island.cove.equipment@gmail.com`)**
   - Who has access: **Anyone**
5. Click **Deploy**, authorize the requested Sheets & Gmail permissions, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
6. Open `assets/js/main.js`, set:
   ```js
   const FORM_ENDPOINT = "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec";
   ```
7. Commit and push the updated `assets/js/main.js`, then submit a test lead on `contact.html` to verify the row appears in **Website Leads** and the email lands in Gmail.
