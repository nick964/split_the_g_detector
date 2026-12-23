// Server-only: sends email through Resend (https://resend.com).
const isProduction = process.env.NODE_ENV === "production";

export function isEmailConfigured() {
  return !isProduction || Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail({ to, subject, text, html }) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    if (isProduction) throw new Error("RESEND_API_KEY and EMAIL_FROM must be set");
    console.log(`[dev] Email not sent (Resend is not configured)\nTo: ${to}\nSubject: ${subject}\n\n${text}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
  });
  if (!response.ok) {
    throw new Error(`Resend returned ${response.status}: ${await response.text()}`);
  }
}
