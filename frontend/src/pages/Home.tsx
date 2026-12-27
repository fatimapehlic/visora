import { useEffect, useState } from "react";
import { Link } from "react-router";
import { subscribeToAuthState, type AuthUser } from "../services/authService";

export default function Home() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        const unsubscribe = subscribeToAuthState((currentUser) => {
            setUser(currentUser);
            setCheckingAuth(false);
        });

        return unsubscribe;
    }, []);

    const volunteerHref = user ? "/dashboard" : "/login";
    const volunteerLabel = checkingAuth
        ? "Loading..."
        : user
          ? "Dashboard"
          : "Log in";

    return (
        <section className="home-page">
            <div className="home-centerpiece">
                <h1 className="sr-only">Visora — Visual assistance</h1>

                <Link to="/request" className="btn btn-primary assistance-btn">
                    Request assistance
                </Link>

                <p className="home-subnote">
                    Anonymous &amp; free • Camera and mic only turn on during a call
                </p>

                <div className="home-volunteer-note">
                    <span>Are you a volunteer?</span>
                    <Link to={volunteerHref} className="home-inline-link">
                        {volunteerLabel}
                    </Link>
                </div>
            </div>
        </section>
    );
}