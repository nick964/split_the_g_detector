import "@/lib/firebase"; // initializes the app that getStorage() uses
import { findUsersByEmail, isValidEmail, normalizeEmail, usersCollection } from "@/lib/users";
import { passwordProblem } from "@/lib/password-rules";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const userName = formData.get("userName");
    const email = normalizeEmail(formData.get("email"));
    const password = formData.get("password");
    const profilePicture = formData.get("profilePicture");

    // Validate request data
    if (!userName || !email || !password) {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ message: "Enter a valid email address" }, { status: 400 });
    }

    const problem = passwordProblem(password);
    if (problem) {
      return NextResponse.json({ message: problem }, { status: 400 });
    }

    // Hash password before storing
    const hashedPassword = await hash(password, 10);

    // Check if the user already exists
    const existingUsers = await findUsersByEmail(email);

    if (existingUsers.length > 0) {
      return NextResponse.json(
        { message: "User already exists" },
        { status: 400 }
      );
    }

     // Upload profile picture if provided
     let profilePictureUrl = null;
     if (profilePicture) {
       const storage = getStorage();
       const storageRef = ref(storage, `profilePics/${email}_${Date.now()}`);
       const fileBuffer = await profilePicture.arrayBuffer();
       await uploadBytes(storageRef, new Uint8Array(fileBuffer));
 
       // Get the URL of the uploaded image
       profilePictureUrl = await getDownloadURL(storageRef);
     }

    // Create user in Firestore
    await usersCollection().doc(email).create({
      name: userName,
      email,
      password: hashedPassword, // Store hashed password
      createdAt: new Date(),
      image: profilePictureUrl
    });

    return NextResponse.json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Error registering user:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
