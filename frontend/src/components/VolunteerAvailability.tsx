import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { doc, getDoc, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import VolunteerRequests from "./VolunteerRequests";

import {
    volunteerRef,
    createVolunteerProfile,
    setVolunteerAvailability,
    refreshVolunteerPresence,
    PRESENCE_TIMEOUT,
    HEARTBEAT_INTERVAL
} from "../services/volunteerService";

type AvailabilityProps = {
    uid: string;
};

type Presence = {
    isAvailable: boolean;
    lastSeenAt: number;
    activeRequestId: string | null;
};

const MAX_ACTIVE_CALL_AGE_MS = 15 * 60 * 1000; // 15 minuta

export default function VolunteerAvailability({
    uid
}: AvailabilityProps) {

    const navigate = useNavigate();

    const [presence, setPresence] = useState<Presence | null>(null);
    const [connected, setConnected] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const online =
        connected &&
        presence !== null &&
        presence.isAvailable &&
        now - presence.lastSeenAt < PRESENCE_TIMEOUT;

    // Preusmjeri na poziv SAMO ako je zahtjev stvarno 'accepted' i mlađi od 15 minuta
    useEffect(() => {
        const reqId = presence?.activeRequestId;
        if (!reqId || reqId === "null") return;

        let active = true;

        getDoc(doc(db, "assistanceRequests", reqId))
            .then((snap) => {
                if (!active) return;
                const data = snap.data();
                if (!data || data.status !== "accepted") return;

                const acceptedAtMs =
                    data.acceptedAt instanceof Timestamp
                        ? data.acceptedAt.toMillis()
                        : 0;

                if (acceptedAtMs > 0 && Date.now() - acceptedAtMs < MAX_ACTIVE_CALL_AGE_MS) {
                    navigate(`/call/${reqId}`);
                }
            })
            .catch(() => {
                // Ako zahtjev ne postoji ili nemaš dozvolu, ostani na Dashboardu
            });

        return () => {
            active = false;
        };
    }, [presence?.activeRequestId, navigate]);

    useEffect(() => {

        let active = true;
        let unsubscribe: (() => void) | undefined;

        async function initializeProfile() {

            try {

                await createVolunteerProfile(uid);

                if (!active) return;

                unsubscribe = onSnapshot(
                    volunteerRef(uid),
                    { includeMetadataChanges: true },

                    (snapshot) => {

                        if (!active) return;

                        if (snapshot.metadata.hasPendingWrites) {
                            return;
                        }

                        const data = snapshot.data();

                        if (
                            !data ||
                            !(data.lastSeenAt instanceof Timestamp)
                        ) {
                            setPresence(null);
                            setConnected(false);
                            setError("Volunteer profile is unavailable.");
                            return;
                        }

                        setPresence({
                            isAvailable: data.isAvailable === true,
                            lastSeenAt: data.lastSeenAt.toMillis(),
                            activeRequestId: data.activeRequestId ?? null
                        });

                        setConnected(!snapshot.metadata.fromCache);
                        setNow(Date.now());
                    },

                    () => {
                        if (!active) return;

                        setConnected(false);
                        setError("Unable to load your availability.");
                    }
                );

            } catch {

                if (active) {
                    setError("Unable to create your volunteer profile.");
                }
            }
        }

        void initializeProfile();

        return () => {
            active = false;
            unsubscribe?.();
        };

    }, [uid]);

    useEffect(() => {

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 5000);

        return () => window.clearInterval(timer);

    }, []);

    useEffect(() => {

        if (!online) return;

        let active = true;

        const heartbeat = window.setInterval(async () => {

            try {

                await refreshVolunteerPresence(uid);

            } catch {

                if (active) {
                    setError("Unable to confirm your availability.");
                }
            }

        }, HEARTBEAT_INTERVAL);

        return () => {
            active = false;
            window.clearInterval(heartbeat);
        };

    }, [online, uid]);

    async function handleAvailability() {

        if (busy || !connected || !presence) return;

        setBusy(true);
        setError("");

        try {

            await setVolunteerAvailability(uid, !online);

        } catch {

            setError(
                "Unable to update your availability. Please try again."
            );

        } finally {

            setBusy(false);
        }
    }

    const status = !presence
        ? error ? "Unavailable" : "Loading availability..."
        : !connected
            ? "Connection unavailable"
            : online
                ? "Online"
                : "Offline";

    return (
        <>
            <div className="dashboard-card">

                <div className="availability-header">

                    <h2>Your availability</h2>

                    <div className="availability-status" role="status">

                        <span
                            className={
                                online
                                    ? "status-dot online"
                                    : "status-dot offline"
                            }
                            aria-hidden="true"
                        />

                        {status}

                    </div>

                </div>

                <p>
                    {online
                        ? "You are available to receive assistance requests."
                        : "Go online when you are ready to provide assistance."}
                </p>

                {error && (
                    <p className="error-message" role="alert">
                        {error}
                    </p>
                )}

                <button
                    type="button"
                    className={
                        online
                            ? "btn btn-outline"
                            : "btn btn-primary"
                    }
                    onClick={handleAvailability}
                    disabled={busy || !connected || !presence}
                >
                    {busy
                        ? "Updating..."
                        : online
                            ? "Go offline"
                            : "Go online"}
                </button>

            </div>

            <VolunteerRequests
                uid={uid}
                online={online}
                activeRequestId={presence?.activeRequestId ?? null}
            />

        </>
    );
}