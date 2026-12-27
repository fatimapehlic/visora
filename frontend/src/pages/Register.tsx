import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import {
    registerVolunteer,
    getAuthError
} from "../services/authService";

function isStrongPassword(password: string): boolean {
    const hasMinLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

    return hasMinLength && hasUpperCase && hasNumber && hasSpecialChar;
}

export default function Register() {

    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [passwordError, setPasswordError] = useState(false);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (loading) return;

        setError("");
        setPasswordError(false);

        if (!name.trim()) {
            setError("Please enter your full name.");
            return;
        }

        if (!isStrongPassword(password)) {
            setError(
                "Password must be at least 8 characters long and include an uppercase letter, a number, and a special character."
            );
            return;
        }

        if (password !== confirmPassword) {
            setPasswordError(true);
            return;
        }

        setLoading(true);

        try {

            await registerVolunteer(
                name,
                email,
                password
            );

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

                <h1>Become a volunteer</h1>

                <p>
                    Make a difference by providing visual
                    assistance to people who need it.
                </p>

                <label htmlFor="name">Full name</label>

                <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(event) =>
                        setName(event.target.value)
                    }
                    autoComplete="name"
                    required
                />

                <label htmlFor="email">Email address</label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                        setEmail(event.target.value)
                    }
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
                        setPasswordError(false);
                        setError("");
                    }}
                    autoComplete="new-password"
                    minLength={8}
                    aria-describedby="password-help"
                    required
                />

                <small
                    id="password-help"
                    className="field-help"
                >
                    At least 8 characters, with an uppercase letter, a number, and a special character.
                </small>

                <label htmlFor="confirmPassword">
                    Confirm password
                </label>

                <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordError(false);
                        setError("");
                    }}
                    className={
                        passwordError ? "input-error" : ""
                    }
                    aria-invalid={passwordError}
                    aria-describedby={
                        passwordError
                            ? "password-error"
                            : undefined
                    }
                    autoComplete="new-password"
                    required
                />

                {passwordError && (
                    <p
                        id="password-error"
                        className="error-message"
                        role="alert"
                    >
                        Passwords do not match.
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
                    {loading
                        ? "Creating account..."
                        : "Create volunteer account"}
                </button>

                <p role="status" className="sr-only">
                    {loading
                        ? "Your account is being created."
                        : ""}
                </p>

                <p>
                    Already a volunteer?{" "}
                    <Link to="/login">Log in</Link>
                </p>

            </form>

        </section>
    );
}