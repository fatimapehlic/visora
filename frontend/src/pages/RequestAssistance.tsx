import { useState } from "react";
import { Link } from "react-router";

export default function RequestAssistance() {

    const [message, setMessage] = useState("");

    function handleRequest() {
        setMessage(
            "The assistance service is not connected yet."
        );
    }

    return (
        <section className="request-page container">

            <div className="request-card">

                <p className="eyebrow">
                    We are here to help
                </p>

                <h1>Request visual assistance</h1>

                <p className="request-description">
                    Connect with a volunteer who can help you
                    understand what is around you through a live
                    video call.
                </p>

                <div className="request-information">

                    <h2>Before you connect</h2>

                    <ul>
                        <li>No account is required.</li>

                        <li>
                            You will need to allow access to your
                            camera and microphone.
                        </li>

                        <li>
                            Only share information that you are
                            comfortable sharing.
                        </li>

                        <li>You can end the call at any time.</li>
                    </ul>

                </div>

                <button
                    type="button"
                    className="btn btn-primary assistance-btn"
                    onClick={handleRequest}
                >
                    Connect to a volunteer
                </button>

                <p role="status" aria-live="polite">
                    {message}
                </p>

                <Link to="/">Return home</Link>

            </div>

        </section>
    );
}