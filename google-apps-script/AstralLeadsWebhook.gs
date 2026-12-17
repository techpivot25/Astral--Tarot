/**
 * Google Apps Script Web App for AstralTarot24.in Lead Capture
 * Sheet Name: AstralTarot24_Leads
 * Recipient Email: astraltarot24@gmail.com
 */

var SHEET_NAME = "AstralTarot24_Leads";
var LEAD_RECIPIENT_EMAIL = "astraltarot24@gmail.com";

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: "AstralTarot24.in Lead Webhook",
      recipient: LEAD_RECIPIENT_EMAIL,
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var timestamp = payload.timestamp || new Date().toISOString();
    var name = String(payload.name || "").trim();
    var zodiacSign = String(payload.zodiacSign || "").trim();
    var mobile = String(payload.mobile || "").trim();
    var city = String(payload.city || "").trim();
    var email = String(payload.email || "").trim();
    var question1 = String(payload.question1 || "").trim();
    var question2 = String(payload.question2 || "").trim();
    var status = String(payload.status || "New Lead");

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        "Timestamp",
        "Name",
        "Zodiac Sign",
        "Mobile Number",
        "City",
        "Email ID",
        "Question 1",
        "Question 2",
        "Status",
      ]);
      sheet.getRange(1, 1, 1, 9).setFontWeight("bold");
    }

    var source = String(payload.source || "").trim();
    var isBookOrContact =
      source === "contact-form" || source === "book-a-reading";
    var sourceLabel = String(
      payload.sourceLabel ||
        (source === "book-a-reading"
          ? "Book a Reading"
          : source === "contact-form"
            ? "Website Contact Form"
            : "Astral Chatbot")
    ).trim();
    var readingType = String(payload.readingType || "").trim();
    var preferredTime = String(payload.preferredTime || "").trim();
    var messageText = String(payload.message || "").trim();

    sheet.appendRow([
      timestamp,
      name,
      zodiacSign,
      mobile,
      city,
      email,
      question1,
      question2,
      status,
    ]);

    var subject = String(payload.emailSubject || "").trim();
    if (!subject) {
      subject = isBookOrContact
        ? "New " +
          sourceLabel +
          " Lead - " +
          name +
          (readingType ? " (" + readingType + ")" : "")
        : "New Tarot Reading Lead - " + name + " (" + city + ")";
    }

    var bodyLines = isBookOrContact
      ? [
          "New Lead from AstralTarot24.in (" + sourceLabel + ")",
          "",
          "Timestamp: " + timestamp,
          "Source: " + sourceLabel,
          "Name: " + name,
          "Email ID: " + email,
          "WhatsApp / Phone: " + (mobile || "Not provided"),
          "Reading Type: " + (readingType || "Not specified"),
          "Preferred Date & Time: " + (preferredTime || "Not specified"),
          "",
          "Message:",
          messageText || question2 || "No message provided.",
        ]
      : [
          "New Lead from Astral Chatbot",
          "",
          "Timestamp: " + timestamp,
          "Name: " + name,
          "Zodiac Sign: " + (zodiacSign || "Not provided"),
          "Mobile Number: " + mobile,
          "City: " + city,
          "Email ID: " + email,
          "Question 1: " + (question1 || "Not asked yet"),
          "Question 2: " + (question2 || "Not asked yet"),
          "Status: " + status,
        ];

    MailApp.sendEmail({
      to: String(payload.recipientEmail || LEAD_RECIPIENT_EMAIL).trim() || LEAD_RECIPIENT_EMAIL,
      replyTo: email || LEAD_RECIPIENT_EMAIL,
      subject: subject,
      body: bodyLines.join("\n"),
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
