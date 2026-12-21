import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";

export default function Register() {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [message, setMessage] = useState("");
    const [passwordError, setPasswordError] = useState(false);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (password !== confirmPassword) {
            setPasswordError(true);
            setMessage("");
            return;
        }

        setPasswordError(false);
        setMessage("Registration is not connected yet.");
    }

    return (
        <section className="auth-page">

            <form className="auth-card" onSubmit={handleSubmit}>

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
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    required
                />

                <label htmlFor="email">Email address</label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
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
                        setMessage("");
                    }}
                    autoComplete="new-password"
                    minLength={8}
                    aria-describedby="password-help"
                    required
                />

                <small id="password-help" className="field-help">
                    Use at least 8 characters.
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
                        setMessage("");
                    }}
                    className={passwordError ? "input-error" : ""}
                    aria-invalid={passwordError}
                    aria-describedby={
                        passwordError ? "password-error" : undefined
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

                <button type="submit" className="btn btn-primary">
                    Create volunteer account
                </button>

                <p role="status">{message}</p>

                <p>
                    Already a volunteer?{" "}
                    <Link to="/login">Log in</Link>
                </p>

            </form>

        </section>
    );
}