import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import {
    loginVolunteer,
    getAuthError
} from "../services/authService";

export default function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (loading) return;

        setError("");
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

    return (
        <section className="auth-page">

            <form
                className="auth-card"
                onSubmit={handleSubmit}
                aria-busy={loading}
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