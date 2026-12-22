import { NavLink } from "react-router";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {

    const { user, loading } = useAuth();

    const isVolunteer = user && !user.isAnonymous;

    return (
        <header className="navbar">

            <nav
                className="nav-container"
                aria-label="Main navigation"
            >

                <NavLink to="/" className="logo" end>
                    visora.
                </NavLink>

                <div className="nav-links">

                    <NavLink to="/" end>
                        Home
                    </NavLink>

                    <NavLink to="/information">
                        Information
                    </NavLink>

                    {!loading && (
                        isVolunteer ? (
                            <NavLink
                                to="/dashboard"
                                className="btn btn-primary"
                            >
                                Dashboard
                            </NavLink>
                        ) : (
                            <>
                                <NavLink to="/login">
                                    Volunteer login
                                </NavLink>

                                <NavLink
                                    to="/register"
                                    className="btn btn-primary"
                                >
                                    Join as a volunteer
                                </NavLink>
                            </>
                        )
                    )}

                </div>

            </nav>

        </header>
    );
}