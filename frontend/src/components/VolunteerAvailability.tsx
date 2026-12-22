import { useEffect, useState } from "react";
import { onSnapshot, Timestamp } from "firebase/firestore";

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
};

export default function VolunteerAvailability({
    uid
}: AvailabilityProps) {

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
                            lastSeenAt: data.lastSeenAt.toMillis()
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

            <div className="dashboard-card">

                <h2>Incoming requests</h2>

                <div className="empty-state">

                    <p>
                        {online
                            ? "You are ready to receive assistance requests."
                            : "Go online to receive assistance requests."}
                    </p>

                    <small>
                        Request matching will be connected
                        in the next development phase.
                    </small>

                </div>

            </div>
        </>
    );
}