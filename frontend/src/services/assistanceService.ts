import { signInAnonymously } from "firebase/auth";

import {
    collection,
    doc,
    onSnapshot,
    runTransaction,
    serverTimestamp,
    Timestamp
} from "firebase/firestore";

import { auth, db } from "../config/firebase";

import type {
    AssistanceRequest,
    RequestStatus
} from "../types/assistance";

export const REQUEST_TIMEOUT = 120_000;

// Anonymous authentication

export async function ensureGuest() {

    await auth.authStateReady();

    const currentUser = auth.currentUser;

    if (currentUser) {

        if (!currentUser.isAnonymous) {
            throw new Error(
                "Please log out of your volunteer account first."
            );
        }

        return currentUser;
    }

    const credential = await signInAnonymously(auth);

    return credential.user;
}

// Create a new assistance request

export async function startAssistanceRequest(uid: string) {

    const guestReference = doc(
        db,
        "guestSessions",
        uid
    );

    const newRequest = doc(
        collection(db, "assistanceRequests")
    );

    return runTransaction(db, async (transaction) => {

        const guestSnapshot =
            await transaction.get(guestReference);

        if (guestSnapshot.exists()) {

            const previousId =
                guestSnapshot.data().activeRequestId;

            const previousReference = doc(
                db,
                "assistanceRequests",
                previousId
            );

            const previousSnapshot =
                await transaction.get(previousReference);

            if (previousSnapshot.exists()) {

                const previous = previousSnapshot.data();

                if (
                    previous.status === "accepted" ||
                    previous.status === "in_progress"
                ) {
                    return previousId;
                }

                if (previous.status === "pending") {

                    const createdAt =
                        previous.createdAt as Timestamp;

                    const expired =
                        Date.now() - createdAt.toMillis()
                        >= REQUEST_TIMEOUT;

                    if (!expired) {
                        return previousId;
                    }

                    transaction.update(previousReference, {
                        status: "expired",
                        endedAt: serverTimestamp()
                    });
                }
            }
        }

        transaction.set(newRequest, {
            requesterId: uid,
            volunteerId: null,
            status: "pending",
            createdAt: serverTimestamp(),
            acceptedAt: null,
            endedAt: null
        });

        transaction.set(guestReference, {
            activeRequestId: newRequest.id
        });

        return newRequest.id;
    });
}

// Cancel a pending assistance request

export async function cancelAssistanceRequest(
    requestId: string
) {

    const reference = doc(
        db,
        "assistanceRequests",
        requestId
    );

    await runTransaction(db, async (transaction) => {

        const snapshot = await transaction.get(reference);

        if (
            !snapshot.exists() ||
            !["pending", "accepted"].includes(
                snapshot.data().status
            )
        ) {
            throw new Error(
                "This request can no longer be cancelled."
            );
        }

        transaction.update(reference, {
            status: "cancelled",
            endedAt: serverTimestamp()
        });
    });
}

// Listen to the guest's current request

export function watchCurrentRequest(
    uid: string,
    onChange: (request: AssistanceRequest | null) => void,
    onError: () => void
) {

    let unsubscribeRequest: (() => void) | undefined;

    const guestReference = doc(
        db,
        "guestSessions",
        uid
    );

    const unsubscribeGuest = onSnapshot(
        guestReference,
        { includeMetadataChanges: true },

        (guestSnapshot) => {

            if (guestSnapshot.metadata.hasPendingWrites) {
                return;
            }

            unsubscribeRequest?.();

            if (!guestSnapshot.exists()) {
                onChange(null);
                return;
            }

            const requestId =
                guestSnapshot.data().activeRequestId;

            const requestReference = doc(
                db,
                "assistanceRequests",
                requestId
            );

            unsubscribeRequest = onSnapshot(
                requestReference,
                { includeMetadataChanges: true },

                (snapshot) => {

                    if (snapshot.metadata.hasPendingWrites) {
                        return;
                    }

                    const data = snapshot.data();

                    if (!data) {
                        onChange(null);
                        return;
                    }

                    if (!(data.createdAt instanceof Timestamp)) {
                        return;
                    }

                    onChange({
                        id: snapshot.id,
                        requesterId: data.requesterId,
                        volunteerId: data.volunteerId,
                        status: data.status as RequestStatus,
                        createdAt: data.createdAt.toMillis()
                    });
                },

                onError
            );
        },

        onError
    );

    return () => {
        unsubscribeGuest();
        unsubscribeRequest?.();
    };
}