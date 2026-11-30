import { escapeHtml } from '@/lib/sanitize'

const shell = (title: string, body: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>body{margin:0;background:#f8f0e5;font-family:Helvetica,Arial,sans-serif;color:#350710}.wrap{max-width:560px;margin:0 auto;padding:32px 20px}.card{background:#fffaf3;border:1px solid #ded1c2;padding:28px}.brand{font-family:Georgia,serif;font-size:22px;color:#650b20;letter-spacing:.08em}h1{font-family:Georgia,serif;font-size:26px;font-weight:400;margin:18px 0 14px;color:#350710}p{font-size:14px;line-height:1.7;color:#655550;margin:0 0 12px}.accent{color:#8f142f;font-family:Georgia,serif}.footer{margin-top:18px;font-size:11px;color:#96877b;letter-spacing:.06em}</style>
</head><body><div class="wrap"><motion></motion><div class="card"><motion></motion><div class="brand">LP38AR · 2026</div><h1>${title}</h1>${body}<p class="footer">Lagos Province 38 Teenagers · Dinner & Awards Night</p></div></div></body></html>`.replaceAll(
  '<motion></motion>',
  ''
)

export const emailTemplates = {
  registrationReceipt: (reference: string) =>
    shell(
      'Registration received',
      `<p>Your registration for Lagos Province 38 Teenagers Dinner & Awards Night 2026 has been received successfully.</p>
<p>We have also received your payment receipt.</p>
<p>Our team will review and verify your payment. Your ticket will be sent to you once payment has been confirmed.</p>
<p>Thank you for registering. We look forward to welcoming you.</p>
<p class="accent">Booking reference: ${escapeHtml(reference)}</p>`
    ),
  paymentVerified: (reference: string) =>
    shell(
      'Payment confirmed',
      `<p>Your payment for booking <span class="accent">${escapeHtml(reference)}</span> has been verified.</p>
<p>Tickets will be issued shortly. You will receive individual ticket emails for each guest.</p>`
    ),
  paymentRejected: (reference: string, notes: string) =>
    shell(
      'Payment could not be verified',
      `<p>We could not verify the payment for booking <span class="accent">${escapeHtml(reference)}</span>.</p>
<p>${escapeHtml(notes || 'Please upload a clear transfer receipt or contact the organizing team.')}</p>`
    ),
  replacementRequested: (reference: string, notes: string) =>
    shell(
      'New receipt needed',
      `<p>Please upload a replacement payment receipt for booking <span class="accent">${escapeHtml(reference)}</span>.</p>
<p>${escapeHtml(notes || 'The previous receipt was unclear or incomplete.')}</p>`
    ),
  ticketIndividual: (attendeeName: string, ticketId: string, reference: string) =>
    shell(
      'Your event ticket',
      `<p>Dear ${escapeHtml(attendeeName)},</p>
<p>Your ticket for <strong>Dinner & Awards Night 2026</strong> is attached.</p>
<p>Ticket ID: <span class="accent">${escapeHtml(ticketId)}</span><br/>Booking: ${escapeHtml(reference)}</p>
<p>Present your QR code at check-in. Dress code: Burgundy & Beige.</p>`
    ),
  ticketSummary: (reference: string, attendeeCount: number) =>
    shell(
      'Tickets issued',
      `<p>Tickets have been issued for booking <span class="accent">${escapeHtml(reference)}</span>.</p>
<p>${attendeeCount} guest ticket(s) were emailed individually. Please ask each guest to check their inbox.</p>`
    ),
}