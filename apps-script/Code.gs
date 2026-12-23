/**
 * Island Cove Equipment LLC — Native Website Lead Form Backend
 * Receives JSON POST from contact.html, validates honeypot, logs to a
 * "Website Leads" Google Sheet, and emails island.cove.equipment@gmail.com.
 */

const NOTIFY_EMAIL = "island.cove.equipment@gmail.com";
const SHEET_NAME = "Website Leads";
const HEADERS = [
  "Timestamp (ET)",
  "First Name",
  "Last Name",
  "Phone",
  "Email",
  "Services Needed",
  "Heard About Us",
  "Heard Other",
  "Street Address",
  "City",
  "State",
  "ZIP",
  "Project Details",
  "Status",
  "Page URL"
];

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    // Honeypot check — silently accept spam without logging or emailing
    if (data.website && String(data.website).trim() !== "") {
      return jsonResponse({ ok: true });
    }

    const firstName = clean(data.firstName);
    const lastName = clean(data.lastName);
    const phone = clean(data.phone);
    if (!firstName || !lastName || !phone) {
      return jsonResponse({ ok: false, error: "Missing required fields" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }

    const timestamp = Utilities.formatDate(new Date(), "America/Detroit", "yyyy-MM-dd HH:mm:ss");
    const email = clean(data.email);
    const services = clean(data.services);
    const hearAbout = clean(data.hearAbout);
    const hearOther = clean(data.hearOther);
    const street = clean(data.street);
    const city = clean(data.city);
    const state = clean(data.state);
    const zip = clean(data.zip);
    const details = clean(data.details);
    const pageUrl = clean(data.pageUrl);

    sheet.appendRow([
      timestamp,
      firstName,
      lastName,
      phone,
      email,
      services,
      hearAbout,
      hearOther,
      street,
      city,
      state,
      zip,
      details,
      "New",
      pageUrl
    ]);

    const fullName = firstName + " " + lastName;
    const addressLine = [street, city, state, zip].filter(Boolean).join(", ") || "(Not provided)";
    const subject = "New Website Lead: " + fullName + (services ? " — " + services : "");
    const body = [
      "New estimate request from islandcoveequipment.com",
      "--------------------------------------------------",
      "Name:            " + fullName,
      "Phone:           " + phone,
      "Email:           " + (email || "(Not provided)"),
      "Services:        " + (services || "(Not specified)"),
      "Heard About Us:  " + hearAbout + (hearOther ? " — " + hearOther : ""),
      "Property Addr:   " + addressLine,
      "Submitted (ET):  " + timestamp,
      "",
      "Project Details:",
      details || "(None provided)",
      "",
      "Sheet: " + ss.getUrl()
    ].join("\n");

    const mailOptions = { name: "Island Cove Website" };
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      mailOptions.replyTo = email;
    }
    GmailApp.sendEmail(NOTIFY_EMAIL, subject, body, mailOptions);

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function clean(val) {
  return val == null ? "" : String(val).trim().slice(0, 2000);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
