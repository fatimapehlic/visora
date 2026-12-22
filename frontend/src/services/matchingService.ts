import {
    collection,
    doc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    runTransaction,
    serverTimestamp,
    setDoc,
    Timestamp
} from "firebase/firestore";

import type { FirestoreError } from "firebase/firestore";

import { db } from "../config/firebase";

import {
    volunteerRef,
    PRESENCE_TIMEOUT
} from "./volunteerService";

import { REQUEST_TIMEOUT } from "./assistanceService";

import type {
    AssistanceRequest,
    RequestStatus
} from "../types/assistance";

// Listen for pending requests

export function watchPendingRequests(
    onChange: (requests: AssistanceRequest[]) => void,
    onError: (error: FirestoreError) => void
) {
    const requestsQuery = query(
        collection(db, "assistanceRequests"),
        where("status", "==", "pending"),
        orderBy("createdAt", "desc"),
        limit(30)
    );

    return onSnapshot(
        requestsQuery,
        { includeMetadataChanges: true },

        (snapshot) => {

            if (snapshot.metadata.fromCache) {
                onChange([]);
                return;
            }

            const requests: AssistanceRequest[] = [];

            snapshot.docs.forEach((document) => {

                const data = document.data();

                if (!(data.createdAt instanceof Timestamp)) {
                    return;
                }

                requests.push({
                    id: document.id,
                    requesterId: data.requesterId,
                    volunteerId: data.volunteerId,
                    status: data.status as RequestStatus,
                    createdAt: data.createdAt.toMillis()
                });
            });

            onChange(requests);
        },

        onError
    );
}

// Listen for requests declined by a volunteer

export function watchDeclinedRequests(
    uid: string,
    onChange: (ids: string[]) => void,
    onError: (error: FirestoreError) => void
) {
    return onSnapshot(
        collection(
            db,
            "volunteers",
            uid,
            "declinedRequests"
        ),

        (snapshot) => {
            onChange(
                snapshot.docs.map((document) => document.id)
            );
        },

        onError
    );
}

// Accept a request

export async function acceptRequest(
    requestId: string,
    volunteerId: string
) {
    const requestReference = doc(
        db,
        "assistanceRequests",
        requestId
    );

    const volunteerReference = volunteerRef(volunteerId);

    await runTransaction(db, async (transaction) => {

        const requestSnapshot =
            await transaction.get(requestReference);

        const volunteerSnapshot =
            await transaction.get(volunteerReference);

        if (!requestSnapshot.exists()) {
            throw new Error("Request not found.");
        }

        if (!volunteerSnapshot.exists()) {
            throw new Error("Volunteer profile not found.");
        }

        const request = requestSnapshot.data();
        const volunteer = volunteerSnapshot.data();

        if (request.status !== "pending") {
            throw new Error(
                "This request is no longer available."
            );
        }

        if (
            !(request.createdAt instanceof Timestamp) ||
            Date.now() - request.createdAt.toMillis()
                >= REQUEST_TIMEOUT
        ) {
            throw new Error("This request has expired.");
        }

        if (
            !volunteer.isAvailable ||
            !(volunteer.lastSeenAt instanceof Timestamp) ||
            Date.now() - volunteer.lastSeenAt.toMillis()
                >= PRESENCE_TIMEOUT
        ) {
            throw new Error("You are currently offline.");
        }

        if (volunteer.activeRequestId) {

            const previousReference = doc(
                db,
                "assistanceRequests",
                volunteer.activeRequestId
            );

            const previousSnapshot =
                await transaction.get(previousReference);

            const previousStatus =
                previousSnapshot.data()?.status;

            if (
                !previousSnapshot.exists() ||
                !["completed", "cancelled", "expired"]
                    .includes(previousStatus)
            ) {
                throw new Error(
                    "You already have an active assistance request."
                );
            }
        }

        transaction.update(requestReference, {
            status: "accepted",
            volunteerId,
            acceptedAt: serverTimestamp()
        });

        transaction.update(volunteerReference, {
            activeRequestId: requestId
        });
    });
}

// Decline a request for this volunteer only

export async function declineRequest(
    requestId: string,
    volunteerId: string
) {
    await setDoc(
        doc(
            db,
            "volunteers",
            volunteerId,
            "declinedRequests",
            requestId
        ),
        {
            declinedAt: serverTimestamp()
        }
    );
}

// Listen to an accepted request

export function watchAssignedRequest(
    requestId: string,
    onChange: (status: RequestStatus) => void,
    onError: (error: FirestoreError) => void
) {
    return onSnapshot(
        doc(db, "assistanceRequests", requestId),

        (snapshot) => {

            if (snapshot.exists()) {
                onChange(
                    snapshot.data().status as RequestStatus
                );
            }
        },

        onError
    );
}

// Cancel an accepted request

export async function cancelAssignedRequest(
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
            snapshot.data().status !== "accepted"
        ) {
            throw new Error("This request is no longer active.");
        }

        transaction.update(reference, {
            status: "cancelled",
            endedAt: serverTimestamp()
        });
    });
}