import { useState } from "react";
import { useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext";

import {
    logoutVolunteer,
    getAuthError
} from "../services/authService";

export default function Dashboard() {

    const { user } = useAuth();
    const navigate = useNavigate();

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleLogout() {

        setError("");
        setLoading(true);

        try {

            await logoutVolunteer();

            navigate("/", { replace: true });

        } catch (error) {

            setError(getAuthError(error));

        } finally {

            setLoading(false);
        }
    }

    if (!user || user.isAnonymous) {
        return null;
    }

    return (
        <section className="dashboard-page container">

            <p className="eyebrow">
                Volunteer dashboard
            </p>

            <h1>
                Welcome, {user.displayName || "volunteer"}!
            </h1>

            <p className="dashboard-description">
                Thank you for being part of the Visora community.
            </p>

            {!user.displayName && (
                <p role="status">
                    Your account is active, but your name
                    has not been saved. You will be able
                    to complete your profile later.
                </p>
            )}

            <div className="dashboard-card">

                <h2>Your account</h2>

                <p>
                    <strong>Name:</strong>{" "}
                    {user.displayName || "Not set"}
                </p>

                <p>
                    <strong>Email:</strong>{" "}
                    {user.email}
                </p>

                <p>
                    <strong>Account type:</strong> Volunteer
                </p>

            </div>

            <div className="dashboard-card">

                <h2>Availability</h2>

                <p>
                    Availability management will be
                    available in the next development phase.
                </p>

            </div>

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

            <button
                type="button"
                className="btn btn-outline"
                onClick={handleLogout}
                disabled={loading}
            >
                {loading ? "Logging out..." : "Log out"}
            </button>

        </section>
    );
}