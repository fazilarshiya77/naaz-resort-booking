import twilio from 'twilio';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Dispatches booking confirmations via SMS (Twilio) and Email (SMTP/Nodemailer).
 * Fallbacks to console simulator if credentials are not specified in .env.
 * 
 * @param {object} booking The confirmed booking object
 * @param {string} phone Guest phone number
 * @param {string} email Guest email address
 */
export async function sendBookingConfirmation(booking, phone, email) {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  const smsBody = `NAAZ LUXURY RESORTS\n` +
                  `--------------------\n` +
                  `Namaste, your stay at ${booking.resortName} is CONFIRMED!\n\n` +
                  `• Suite: ${booking.roomName}\n` +
                  `• Dates: ${booking.checkin} to ${booking.checkout}\n` +
                  `• Guests: ${booking.guests}\n` +
                  `• Paid: ₹${booking.pricePaid.toLocaleString('en-IN')}\n` +
                  `• Reservation ID: ${booking.id}\n\n` +
                  `We look forward to welcoming you. Pura Vida!`;

  // --- 1. SMS Dispatch Handler ---
  let smsStatus = "SIMULATED";
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const client = twilio(twilioSid, twilioToken);
      await client.messages.create({
        body: smsBody,
        from: twilioFrom,
        to: phone
      });
      smsStatus = "DISPATCHED";
      console.log(`[SMS Service] Real SMS successfully sent to ${phone}`);
    } catch (err) {
      smsStatus = `FAILED (${err.message})`;
      console.error(`[SMS Service] Failed to send real SMS via Twilio:`, err.message);
    }
  } else {
    // SMS Simulator Print
    console.log(`
┌────────────────────────────────────────────────────────┐
│             SMS DISPATCH SIMULATOR (NO CREDENTIALS)    │
├────────────────────────────────────────────────────────┤
│ TO:   ${phone.padEnd(49)} │
│ FROM: NAAZ_CONCIERGE                                   │
├────────────────────────────────────────────────────────┤
│ ${smsBody.replace(/\n/g, '\n│ ').padEnd(52)}  │
└────────────────────────────────────────────────────────┘
    `);
  }

  // --- 2. Email Dispatch Handler ---
  let emailStatus = "SIMULATED";
  const emailHtml = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f4f7f5; padding: 40px; color: #1e2924; line-height: 1.6;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.05); border: 1px solid rgba(0,0,0,0.05);">
        
        <!-- Header Banner -->
        <div style="background-color: #2d5a44; padding: 40px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; letter-spacing: 1px;">NAAZ LUXURY RESORTS</h1>
          <p style="margin: 10px 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: 2px; color: #e5b23e;">Sanctuary Booking Receipt</p>
        </div>

        <!-- Content Body -->
        <div style="padding: 40px;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; margin-top: 0; color: #2d5a44;">Reservation Confirmed</h2>
          <p>Dear Guest,</p>
          <p>We are delighted to confirm your luxury stay at <strong>${booking.resortName}</strong>. Below are your booking summaries and itinerary details:</p>
          
          <!-- Receipt Details -->
          <div style="background-color: #f9fbf9; border-radius: 8px; padding: 24px; margin: 24px 0; border-left: 4px solid #2d5a44;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; font-weight: bold; font-size: 14px; color: #7f938a; text-transform: uppercase;">Receipt ID</td>
                <td style="padding: 6px 0; text-align: right; font-weight: bold;">${booking.id}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; font-size: 14px; color: #7f938a; text-transform: uppercase;">Suite Type</td>
                <td style="padding: 6px 0; text-align: right; font-weight: bold;">${booking.roomName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; font-size: 14px; color: #7f938a; text-transform: uppercase;">Check-in Date</td>
                <td style="padding: 6px 0; text-align: right;">${booking.checkin}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; font-size: 14px; color: #7f938a; text-transform: uppercase;">Check-out Date</td>
                <td style="padding: 6px 0; text-align: right;">${booking.checkout}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; font-size: 14px; color: #7f938a; text-transform: uppercase;">Guests</td>
                <td style="padding: 6px 0; text-align: right;">${booking.guests} Registered</td>
              </tr>
              <tr style="border-top: 1px solid rgba(0,0,0,0.06);">
                <td style="padding: 12px 0 0; font-weight: bold; font-size: 16px; color: #2d5a44;">Total Paid</td>
                <td style="padding: 12px 0 0; text-align: right; font-weight: bold; font-size: 20px; color: #2d5a44;">₹${booking.pricePaid.toLocaleString('en-IN')}</td>
              </tr>
            </table>
          </div>

          ${booking.requests ? `
            <p style="font-size: 14px; font-style: italic; color: #4a5d55; background-color: #fafafa; padding: 12px 16px; border-radius: 6px; border: 1px dashed #7f938a;">
              <strong>Special Requests:</strong> "${booking.requests}"
            </p>
          ` : ''}

          <p style="margin-top: 32px;">A confirmation text has also been dispatched to your mobile number <strong>${phone}</strong>. If you need any adjustments or airport transfer arrangements, please reply directly to this mail to coordinate with your personal concierge.</p>
          
          <p style="margin-bottom: 0;">Warmest regards,<br><strong style="color: #2d5a44;">Naaz Concierge Desk</strong></p>
        </div>

        <!-- Footer -->
        <div style="background-color: #eef2ef; padding: 20px; text-align: center; font-size: 12px; color: #7f938a; border-top: 1px solid rgba(0,0,0,0.05);">
          &copy; 2026 Naaz Luxury Resorts Ltd. All rights reserved.
        </div>
      </div>
    </div>
  `;

  if (smtpHost && smtpPort && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort),
        secure: parseInt(smtpPort) === 465, // true for 465, false for other ports
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      await transporter.sendMail({
        from: '"Naaz Luxury Resorts" <concierge@naazresorts.com>',
        to: email,
        subject: `Reservation Confirmed - ${booking.resortName} [ID: ${booking.id}]`,
        html: emailHtml
      });
      emailStatus = "DISPATCHED";
      console.log(`[Email Service] Real confirmation email successfully sent to ${email}`);
    } catch (err) {
      emailStatus = `FAILED (${err.message})`;
      console.error(`[Email Service] Failed to send real confirmation email:`, err.message);
    }
  } else {
    // Email Simulator Print
    console.log(`
┌────────────────────────────────────────────────────────┐
│            EMAIL DISPATCH SIMULATOR (NO CREDENTIALS)   │
├────────────────────────────────────────────────────────┤
│ TO:      ${email.padEnd(45)} │
│ SUBJECT: Reservation Confirmed - ${booking.resortName.padEnd(23)} │
├────────────────────────────────────────────────────────┤
│ [HTML Email Generated - Rendering Summary]             │
│ • Resort: ${booking.resortName.padEnd(44)} │
│ • Suite:  ${booking.roomName.padEnd(44)} │
│ • Nights: ${booking.checkin} to ${booking.checkout.padEnd(26)} │
│ • Total:  ₹${booking.pricePaid.toLocaleString('en-IN').padEnd(43)} │
└────────────────────────────────────────────────────────┘
    `);
  }

  return { smsStatus, emailStatus };
}
