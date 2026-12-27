import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import {
    loginVolunteer,
    resetVolunteerPassword,
    getAuthError
} from "../services/authService";

export default function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (loading) return;

        setError("");
        setMessage("");
        setLoading(true);

        try {

            await loginVolunteer(email, password);

            navigate("/dashboard", { replace: true });

        } catch (error) {

            setError(getAuthError(error));

        } finally {

            setLoading(false);
        }
    }

    async function handleForgotPassword() {
        setError("");
        setMessage("");

        if (!email.trim()) {
            setError("Please enter your email address first to reset your password.");
            return;
        }

        setResetLoading(true);

        try {
            await resetVolunteerPassword(email);
            setMessage(
                "Password reset link sent. Please check your email inbox."
            );
        } catch (error) {
            setError(getAuthError(error));
        } finally {
            setResetLoading(false);
        }
    }

    return (
        <section className="auth-page">

            <form
                className="auth-card"
                onSubmit={handleSubmit}
                aria-busy={loading || resetLoading}
            >

                <h1>Volunteer login</h1>

                <p>Log in to your Visora volunteer account.</p>

                <label htmlFor="email">Email address</label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        setError("");
                        setMessage("");
                    }}
                    autoComplete="email"
                    required
                />

                <label htmlFor="password">Password</label>

                <input
                    id="password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(event) => {
                        setPassword(event.target.value);
                        setError("");
                    }}
                    autoComplete="current-password"
                    required
                />

                <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleForgotPassword}
                    disabled={resetLoading || loading}
                    style={{ alignSelf: "flex-start", marginBottom: "8px" }}
                >
                    {resetLoading ? "Sending reset link..." : "Forgot password?"}
                </button>

                {message && (
                    <p className="success-message" role="status">
                        {message}
                    </p>
                )}

                {error && (
                    <p
                        className="error-message"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                >
                    {loading ? "Logging in..." : "Log in"}
                </button>

                <p role="status" className="sr-only">
                    {loading ? "Logging in to your account." : ""}
                </p>

                <p>
                    Not a volunteer yet?{" "}
                    <Link to="/register">Join Visora</Link>
                </p>

                <p>
                    Need visual assistance?{" "}
                    <Link to="/request">
                        Request assistance
                    </Link>
                </p>

            </form>

        </section>
    );
}