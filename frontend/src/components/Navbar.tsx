import { NavLink } from "react-router";

export default function Navbar() {
    return (
        <header className="navbar">

            <nav
                className="nav-container"
                aria-label="Main navigation"
            >

                <NavLink to="/" className="logo">
                    visora.
                </NavLink>

                <div className="nav-links">

                    <NavLink to="/" end>
                        Home
                    </NavLink>

                    <NavLink to="/information">
                        Information
                    </NavLink>

                    <NavLink to="/login">
                        Volunteer login
                    </NavLink>

                    <NavLink
                        to="/register"
                        className="btn btn-primary"
                    >
                        Join as a volunteer
                    </NavLink>

                </div>

            </nav>

        </header>
    );
}