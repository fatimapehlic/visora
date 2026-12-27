import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
    watchPendingRequests,
    watchDeclinedRequests,
    acceptRequest,
    declineRequest,
    watchAssignedRequest,
    cancelAssignedRequest
} from "../services/matchingService";

import { REQUEST_TIMEOUT } from "../services/assistanceService";

import type {
    AssistanceRequest,
    RequestStatus
} from "../types/assistance";

type RequestsProps = {
    uid: string;
    online: boolean;
    activeRequestId: string | null;
};

export default function VolunteerRequests({
    uid,
    online,
    activeRequestId
}: RequestsProps) {

    const hasValidActiveRequest =
        typeof activeRequestId === "string" &&
        activeRequestId.trim() !== "" &&
        activeRequestId !== "null";

    if (hasValidActiveRequest) {
        return (
            <AssignedRequest
                key={activeRequestId}
                requestId={activeRequestId}
                uid={uid}
                online={online}
            />
        );
    }

    return <PendingRequests uid={uid} online={online} />;
}

function AssignedRequest({
    requestId,
    uid,
    online
}: {
    requestId: string;
    uid: string;
    online: boolean;
}) {

    const navigate = useNavigate();

    const [status, setStatus] = useState<RequestStatus | null>(null);
    const [missingOrFailed, setMissingOrFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {

        return watchAssignedRequest(
            requestId,
            (nextStatus) => {
                setMissingOrFailed(false);
                setStatus(nextStatus);
            },
            () => {
                setMissingOrFailed(true);
            }
        );

    }, [requestId]);

    async function handleCancel() {

        if (busy) return;

        setBusy(true);
        setError("");

        try {

            await cancelAssignedRequest(requestId);

        } catch {

            setError("Unable to cancel the request.");

        } finally {

            setBusy(false);
        }
    }

    // Ako je poziv završen, otkazan, istekao ili ne postoji — automatski prikaži nove zahtjeve
    if (
        missingOrFailed ||
        status === "cancelled" ||
        status === "completed" ||
        status === "expired"
    ) {
        return <PendingRequests uid={uid} online={online} />;
    }

    return (
        <div className="dashboard-card">

            <h2>Active assistance request</h2>

            {status === null ? (

                <p role="status">
                    Loading your request...
                </p>

            ) : (

                <>
                    <p
                        className="success-message"
                        role="status"
                    >
                        Request accepted successfully.
                    </p>

                    <p>
                        You have been connected with
                        an assistance seeker.
                    </p>

                    <div className="request-actions">
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate(`/call/${requestId}`)}
                            disabled={busy}
                        >
                            Join video call
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={handleCancel}
                            disabled={busy}
                        >
                            {busy
                                ? "Cancelling..."
                                : "Cancel connection"}
                        </button>
                    </div>
                </>
            )}

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

        </div>
    );
}

function PendingRequests({
    uid,
    online
}: {
    uid: string;
    online: boolean;
}) {

    return (
        <div className="dashboard-card">

            <h2>Incoming requests</h2>

            {online ? (

                <OnlineRequests uid={uid} />

            ) : (

                <div className="empty-state">
                    <p>
                        Go online to receive assistance requests.
                    </p>
                </div>

            )}

        </div>
    );
}

function OnlineRequests({ uid }: { uid: string }) {

    const [requests, setRequests] =
        useState<AssistanceRequest[]>([]);

    const [declined, setDeclined] =
        useState<string[] | null>(null);

    const [now, setNow] =
        useState(() => Date.now());

    const [busyId, setBusyId] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {

        const unsubscribe = watchPendingRequests(
            setRequests,

            (error) => {

                console.error(
                    "Request listener error:",
                    error.message
                );

                setError("Unable to load incoming requests.");
            }
        );

        const unsubscribeDeclined = watchDeclinedRequests(
            uid,
            setDeclined,
            () => setError("Unable to load declined requests.")
        );

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => {
            unsubscribe();
            unsubscribeDeclined();
            window.clearInterval(timer);
        };

    }, [uid]);

    const visibleRequests = requests.filter(
        (request) =>
            now - request.createdAt < REQUEST_TIMEOUT
            && !declined?.includes(request.id)
    );

    async function handleAccept(requestId: string) {

        if (busyId) return;

        setBusyId(requestId);
        setError("");

        try {

            await acceptRequest(requestId, uid);

        } catch {

            setError(
                "Unable to accept this request. " +
                "It may have expired or been accepted by another volunteer."
            );

        } finally {

            setBusyId("");
        }
    }

    async function handleDecline(requestId: string) {

        if (busyId) return;

        setBusyId(requestId);
        setError("");

        try {

            await declineRequest(requestId, uid);

        } catch {

            setError("Unable to decline this request.");

        } finally {

            setBusyId("");
        }
    }

    return (
        <>
            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

            {declined === null ? (

                <p role="status">
                    Loading requests...
                </p>

            ) : visibleRequests.length === 0 ? (

                <div className="empty-state" role="status">
                    <p>Waiting for assistance requests...</p>
                </div>

            ) : (

                <>
                    <p role="status">
                        {visibleRequests.length} incoming{" "}
                        {visibleRequests.length === 1
                            ? "request"
                            : "requests"}
                    </p>

                    {visibleRequests.map((request) => {

                        const remainingSeconds = Math.max(
                            0,
                            Math.ceil(
                                (
                                    REQUEST_TIMEOUT -
                                    (now - request.createdAt)
                                ) / 1000
                            )
                        );

                        return (
                            <article
                                className="incoming-request"
                                key={request.id}
                            >

                                <h3>
                                    Visual assistance requested
                                </h3>

                                <p>
                                    Someone needs your help.
                                </p>

                                <p className="request-expiry">
                                    Expires in {remainingSeconds} seconds
                                </p>

                                <div className="request-actions">

                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        disabled={busyId !== ""}
                                        onClick={() =>
                                            handleAccept(request.id)
                                        }
                                    >
                                        Accept
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        disabled={busyId !== ""}
                                        onClick={() =>
                                            handleDecline(request.id)
                                        }
                                    >
                                        Decline
                                    </button>

                                </div>

                            </article>
                        );
                    })}
                </>
            )}
        </>
    );
}