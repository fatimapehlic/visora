import { lazy, Suspense } from "react";
import { Routes, Route, Link } from "react-router";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import RequireVolunteer from "./components/RequireVolunteer";

import Home from "./pages/Home";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const RequestAssistance = lazy(() => import("./pages/RequestAssistance"));
const Information = lazy(() => import("./pages/Information"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const CallPage = lazy(() => import("./pages/CallPage"));

import "./App.css";

export default function App() {
    return (
        <div className="app">

            <a className="skip-link" href="#main-content">
                Skip to main content
            </a>

            <Navbar />

            <main id="main-content" tabIndex={-1}>

                <Suspense
                    fallback={
                        <div className="container" role="status" aria-live="polite">
                            <p>Loading...</p>
                        </div>
                    }
                >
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

                        <Route
                            path="/call/:requestId"
                            element={<CallPage />}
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

                    </Routes>
                </Suspense>

            </main>

            <Footer />

        </div>
    );
}