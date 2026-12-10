/**
 * Google Apps Script Web App for AstralTarot24.in Lead Capture
 * Sheet Name: AstralTarot24_Leads
 * Recipient Email: astraltarot24@gmail.com
 */

var SHEET_NAME = "AstralTarot24_Leads";
var LEAD_RECIPIENT_EMAIL = "astraltarot24@gmail.com";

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

    var subject = "New Tarot Reading Lead - " + name + " (" + city + ")";
    var body = [
      "New Tarot Reading Lead from Astral Chatbot",
      "",
      "Timestamp: " + timestamp,
      "Name: " + name,
      "Zodiac Sign: " + (zodiacSign || "Not provided"),
      "Mobile Number: " + mobile,
      "City: " + city,
      "Email ID: " + email,
      "Question 1: " + (question1 || "Not provided"),
      "Question 2: " + (question2 || "Not provided"),
      "Status: " + status,
    ].join("\n");

    MailApp.sendEmail({
      to: LEAD_RECIPIENT_EMAIL,
      replyTo: email || LEAD_RECIPIENT_EMAIL,
      subject: subject,
      body: body,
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
