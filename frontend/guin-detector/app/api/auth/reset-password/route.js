import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { adminDb } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/users";
import { isResetTokenValid, readResetToken } from "@/lib/password-reset";
import { passwordProblem } from "@/lib/password-rules";

const invalidLink = () =>
  NextResponse.json(
    { message: "This reset link is invalid or has expired. Please request a new one." },
    { status: 400 }
  );

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = body?.password;

  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ message: problem }, { status: 400 });

  const userId = readResetToken(token);
  if (!userId) return invalidLink();

  try {
    const userRef = usersCollection().doc(userId);
    const user = await userRef.get();
    if (!user.exists || !isResetTokenValid(token, user.data().password)) return invalidLink();

    const newHash = await hash(password, 10);

    // Check again inside the transaction so a link can't be used twice at once.
    const updated = await adminDb.runTransaction(async (transaction) => {
      const current = await transaction.get(userRef);
      if (!current.exists || !isResetTokenValid(token, current.data().password)) return false;
      transaction.update(userRef, { password: newHash });
      return true;
    });
    if (!updated) return invalidLink();

    return NextResponse.json({ message: "Password updated", email: userId });
  } catch (error) {
    console.error("Error resetting password:", error);
    return NextResponse.json({ message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
