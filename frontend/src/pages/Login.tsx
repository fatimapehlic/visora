import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";

export default function Login() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setMessage("Authentication is not connected yet.");
    }

    return (
        <section className="auth-page">

            <form className="auth-card" onSubmit={handleSubmit}>

                <h1>Volunteer login</h1>

                <p>Log in to your Visora volunteer account.</p>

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
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                />

                <button type="submit" className="btn btn-primary">
                    Log in
                </button>

                <p role="status">{message}</p>

                <p>
                    Not a volunteer yet?{" "}
                    <Link to="/register">Join Visora</Link>
                </p>

                <p>
                    Need visual assistance?{" "}
                    <Link to="/request">Request assistance</Link>
                </p>

            </form>

        </section>
    );
}