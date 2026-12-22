import { Routes, Route, Link } from "react-router";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RequestAssistance from "./pages/RequestAssistance";
import Information from "./pages/Information";
import Dashboard from "./pages/Dashboard";
import RequireVolunteer from "./components/RequireVolunteer";

import "./App.css";

export default function App() {
    return (
        <div className="app">

            <a className="skip-link" href="#main-content">
                Skip to main content
            </a>

            <Navbar />

            <main id="main-content" tabIndex={-1}>

                <Routes>

                    <Route path="/" element={<Home />} />

                    <Route path="/login" element={<Login />} />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/request"
                        element={<RequestAssistance />}
                    />

                    <Route
                        path="*"
                        element={
                            <section className="container not-found">
                                <h1>Page not found</h1>

                                <p>
                                    The requested page does not exist.
                                </p>

                                <Link to="/">Return home</Link>
                            </section>
                        }
                    />
                    <Route
                        path="/information"
                        element={<Information />}
                    />
                    <Route
                        path="/dashboard"
                        element={
                             <RequireVolunteer>
                                 <Dashboard />
                             </RequireVolunteer>
                        }
/>

                </Routes>

            </main>

            <Footer />

        </div>
    );
}