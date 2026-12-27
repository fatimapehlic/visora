import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    sendPasswordResetEmail,
    sendEmailVerification,
    onAuthStateChanged,
    type User
} from "firebase/auth";

import { FirebaseError } from "firebase/app";
import { auth } from "../config/firebase";

export type AuthUser = User;

export async function registerVolunteer(
    name: string,
    email: string,
    password: string
) {
    const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
    );

    // Send email verification automatically upon registration
    try {
        await sendEmailVerification(credential.user);
    } catch {
        // Verification email can also be resent later from the dashboard
    }

    // The account already exists at this point.
    try {
        await updateProfile(credential.user, {
            displayName: name.trim()
        });

        return { profileSaved: true };
    } catch {
        return { profileSaved: false };
    }
}

export async function loginVolunteer(
    email: string,
    password: string
) {
    return signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
    );
}

export async function resetVolunteerPassword(email: string) {
    await sendPasswordResetEmail(auth, email.trim());
}

export async function sendVolunteerVerificationEmail() {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
        await sendEmailVerification(auth.currentUser);
    }
}

export async function logoutVolunteer() {
    await signOut(auth);
}

export function subscribeToAuthState(
    callback: (user: AuthUser | null) => void
) {
    return onAuthStateChanged(auth, callback);
}

export function getAuthError(error: unknown): string {

    if (error instanceof FirebaseError) {

        switch (error.code) {

            case "auth/email-already-in-use":
                return "An account with this email already exists.";

            case "auth/invalid-email":
                return "Please enter a valid email address.";

            case "auth/missing-email":
                return "Please enter your email address first.";

            case "auth/weak-password":
            case "auth/password-does-not-meet-requirements":
                return "Your password does not meet the security requirements.";

            case "auth/invalid-credential":
            case "auth/wrong-password":
            case "auth/user-not-found":
                return "Incorrect email address or password.";

            case "auth/too-many-requests":
                return "Too many attempts. Please try again later.";

            case "auth/network-request-failed":
                return "Network error. Please check your internet connection.";

            case "auth/user-disabled":
                return "This account has been disabled.";
        }
    }

    return "Something went wrong. Please try again.";
}