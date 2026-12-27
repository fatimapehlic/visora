import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext";

import {
    ensureGuest,
    startAssistanceRequest,
    cancelAssistanceRequest,
    watchCurrentRequest,
    REQUEST_TIMEOUT
} from "../services/assistanceService";

import type {
    AssistanceRequest
} from "../types/assistance";

export default function RequestAssistance() {

    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [request, setRequest] =
        useState<AssistanceRequest | null>(null);

    const [loadedUid, setLoadedUid] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [now, setNow] = useState(() => Date.now());

    const guestUid = user?.isAnonymous ? user.uid : null;

    const currentRequest =
        guestUid && request?.requesterId === guestUid
            ? request
            : null;

    const waiting =
        currentRequest?.status === "pending";

    const expired =
        waiting &&
        currentRequest !== null &&
        now - currentRequest.createdAt >= REQUEST_TIMEOUT;

    const accepted =
        currentRequest?.status === "accepted" ||
        currentRequest?.status === "in_progress";

    const restoring =
        guestUid !== null && loadedUid !== guestUid;

    useEffect(() => {

        if (!guestUid) return;

        return watchCurrentRequest(
            guestUid,

            (current) => {
                setRequest(current);
                setLoadedUid(guestUid);
                setNow(Date.now());
            },

            () => {
                setError(
                    "Unable to load your request. Please refresh the page."
                );
            }
        );

    }, [guestUid]);

    useEffect(() => {
        if (accepted && currentRequest?.id) {
            navigate(`/call/${currentRequest.id}`);
        }
    }, [accepted, currentRequest?.id, navigate]);

    useEffect(() => {

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => window.clearInterval(timer);

    }, []);

    async function handleRequest() {

        if (busy) return;

        setBusy(true);
        setError("");

        try {

            const guest = await ensureGuest();

            await startAssistanceRequest(guest.uid);

        } catch (error) {

            setError(
                error instanceof Error &&
                error.message ===
                    "Please log out of your volunteer account first."
                    ? error.message
                    : "Unable to send your request. Please try again."
            );

        } finally {

            setBusy(false);
        }
    }

    async function handleCancel() {

        if (!currentRequest || busy) return;

        setBusy(true);
        setError("");

        try {

            await cancelAssistanceRequest(
                currentRequest.id
            );

        } catch {

            setError(
                "Unable to cancel your request. Please try again."
            );

        } finally {

            setBusy(false);
        }
    }

    const remainingSeconds = currentRequest
        ? Math.max(
            0,
            Math.ceil(
                (
                    REQUEST_TIMEOUT -
                    (now - currentRequest.createdAt)
                ) / 1000
            )
        )
        : 120;

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return (
        <section className="request-page container">

            <div className="request-card">

                <h1>Request visual assistance</h1>

                {loading || restoring ? (

                    <p role="status">
                        Loading your assistance session...
                    </p>

                ) : user && !user.isAnonymous ? (

                    <p>
                        You are currently logged in as a volunteer.
                        Please log out before requesting assistance.
                    </p>

                ) : accepted ? (

                    <div className="waiting-panel">

                        <h2>
                            A volunteer has accepted your request!
                        </h2>

                        <p>
                            You have been successfully matched
                            with a volunteer.
                        </p>

                        <p>
                            Redirecting to your video call...
                        </p>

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

                ) : waiting && !expired ? (

                    <div className="waiting-panel">

                        <div
                            className="waiting-spinner"
                            aria-hidden="true"
                        />

                        <h2>Waiting for a volunteer</h2>

                        <p>
                            Your assistance request has been sent.
                        </p>

                        <p className="waiting-timer">
                            {minutes}:
                            {String(seconds).padStart(2, "0")}
                        </p>

                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={handleCancel}
                            disabled={busy}
                        >
                            {busy
                                ? "Cancelling..."
                                : "Cancel request"}
                        </button>

                    </div>

                ) : (

                    <>

                        <div className="request-information">

                            <h2>Before you connect</h2>

                            <ul>
                                <li>No account is required.</li>

                                <li>
                                    Camera and microphone access
                                    will be needed during the call.
                                </li>

                                <li>
                                    Only share information you
                                    are comfortable sharing.
                                </li>

                                <li>
                                    You can end the call at any time.
                                </li>
                            </ul>

                        </div>

                        <button
                            type="button"
                            className="btn btn-primary assistance-btn"
                            onClick={handleRequest}
                            disabled={busy}
                        >
                            {busy
                                ? "Sending request..."
                                : expired ||
                                  currentRequest?.status === "expired"
                                    ? "Try again"
                                    : "Connect to a volunteer"}
                        </button>

                    </>

                )}

                <p
                    className="request-status-message"
                    role="status"
                >
                    {expired ||
                    currentRequest?.status === "expired"
                        ? "No volunteer accepted in time. You can try again."
                        : currentRequest?.status === "cancelled"
                            ? "Your request has been cancelled."
                            : accepted
                                ? "A volunteer has accepted your request."
                                : waiting
                                    ? "Searching for an available volunteer."
                                    : busy
                                        ? "Sending your assistance request."
                                        : ""}
                </p>

                {error && (
                    <p className="error-message" role="alert">
                        {error}
                    </p>
                )}

                {user && !user.isAnonymous ? (

                    <Link to="/dashboard">
                        Return to dashboard
                    </Link>

                ) : (

                    <Link to="/">
                        Return home
                    </Link>

                )}

            </div>

        </section>
    );
}