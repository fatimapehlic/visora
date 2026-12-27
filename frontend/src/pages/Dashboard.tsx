import { useState } from "react";
import { useNavigate } from "react-router";
import VolunteerHistory from "../components/VolunteerHistory";
import { useAuth } from "../contexts/AuthContext";

import {
    logoutVolunteer,
    getAuthError
} from "../services/authService";

import {
    setVolunteerAvailability
} from "../services/volunteerService";

import VolunteerAvailability from "../components/VolunteerAvailability";

export default function Dashboard() {

    const { user } = useAuth();
    const navigate = useNavigate();

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleLogout() {

        if (!user || loading) return;

        setError("");
        setLoading(true);

        try {

            try {

                await setVolunteerAvailability(
                    user.uid,
                    false
                );

            } catch {

                // Presence will expire if the database
                // cannot be reached during logout.
            }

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

            <VolunteerAvailability
                key={user.uid}
                uid={user.uid}
            />

            <VolunteerHistory uid={user.uid} />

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