import { NextResponse, after } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { findUsersByEmail, isValidEmail, normalizeEmail } from "@/lib/users";
import { createResetToken, RESET_LINK_MINUTES } from "@/lib/password-reset";
import { isEmailConfigured, sendEmail } from "@/lib/email";

const COOLDOWN_MS = 2 * 60 * 1000;

// Never built from the request's Host header, which the sender controls.
const siteUrl =
  process.env.NEXTAUTH_URL ||
  (process.env.NODE_ENV === "production" ? "https://www.splittheg.app" : "http://localhost:3000");

async function sendResetLink(email) {
  const [user] = await findUsersByEmail(email);
  if (!user) return;

  // Claim the cooldown in a transaction so parallel requests send only one email.
  const account = await adminDb.runTransaction(async (transaction) => {
    const data = (await transaction.get(user.ref)).data();
    if (!data) return null;
    const lastRequest = data.passwordResetRequestedAt?.toMillis?.() ?? 0;
    if (Date.now() - lastRequest < COOLDOWN_MS) return null;
    transaction.update(user.ref, { passwordResetRequestedAt: new Date() });
    return data;
  });
  if (!account) return;

  // The token goes after the # so it stays out of server logs and Referer headers.
  const link = new URL("/auth/reset-password", siteUrl);
  link.hash = `token=${createResetToken(user.id, account.password)}`;

  const intro = account.password
    ? "Someone asked to reset the password for your Split The G account."
    : "Someone asked to reset the password for your Split The G account. You currently sign in with Google and can keep doing that, or you can use this link to add a password too.";
  const outro = `This link works once and expires in ${RESET_LINK_MINUTES} minutes. If this wasn't you, you can ignore this email.`;

  try {
    await sendEmail({
      to: user.id,
      subject: "Reset your Split The G password",
      text: `${intro}\n\n${link}\n\n${outro}`,
      html: `<p>${intro}</p><p><a href="${link}">Choose a new password</a></p><p>${outro}</p>`,
    });
  } catch (error) {
    // Let them try again right away, since nothing was sent.
    await user.ref.update({ passwordResetRequestedAt: FieldValue.delete() });
    throw error;
  }
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const email = body?.email;

  if (!isValidEmail(normalizeEmail(email))) {
    return NextResponse.json({ message: "Enter a valid email address" }, { status: 400 });
  }
  if (!isEmailConfigured()) {
    console.error("Password reset is unavailable: RESEND_API_KEY and EMAIL_FROM must be set");
    return NextResponse.json(
      { message: "Password reset is unavailable right now. Please try again later." },
      { status: 503 }
    );
  }

  // Runs after the response, so neither the reply nor its timing shows whether
  // the account exists.
  after(async () => {
    try {
      await sendResetLink(email);
    } catch (error) {
      console.error("Error sending password reset email:", error);
    }
  });

  return NextResponse.json({ message: "If that email has an account, a reset link is on its way." });
}
