import {
    doc,
    runTransaction,
    serverTimestamp,
    Timestamp
} from "firebase/firestore";

import { db } from "../config/firebase";

export const PRESENCE_TIMEOUT = 90_000;
export const HEARTBEAT_INTERVAL = 30_000;

export function volunteerRef(uid: string) {
    return doc(db, "volunteers", uid);
}

export async function createVolunteerProfile(uid: string) {

    const reference = volunteerRef(uid);

    await runTransaction(db, async (transaction) => {

        const snapshot = await transaction.get(reference);

        if (!snapshot.exists()) {

            transaction.set(reference, {
                isAvailable: false,
                createdAt: serverTimestamp(),
                lastSeenAt: serverTimestamp()
            });
        }
    });
}

export async function setVolunteerAvailability(
    uid: string,
    isAvailable: boolean
) {

    const reference = volunteerRef(uid);

    await runTransaction(db, async (transaction) => {

        const snapshot = await transaction.get(reference);

        if (!snapshot.exists()) {

            if (!isAvailable) return;

            throw new Error("Volunteer profile not found.");
        }

        transaction.update(reference, {
            isAvailable,
            lastSeenAt: serverTimestamp()
        });
    });
}

export async function refreshVolunteerPresence(uid: string) {

    const reference = volunteerRef(uid);

    await runTransaction(db, async (transaction) => {

        const snapshot = await transaction.get(reference);

        if (!snapshot.exists()) return;

        const data = snapshot.data();

        if (data.isAvailable !== true) return;

        if (!(data.lastSeenAt instanceof Timestamp)) return;

        const elapsedTime =
            Date.now() - data.lastSeenAt.toMillis();

        if (elapsedTime >= PRESENCE_TIMEOUT) return;

        transaction.update(reference, {
            lastSeenAt: serverTimestamp()
        });
    });
}