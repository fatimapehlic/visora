import { Link } from "react-router";

const steps = [
    {
        id: 1,
        title: "Request assistance",
        description:
            "Request visual assistance without creating an account."
    },
    {
        id: 2,
        title: "Get connected",
        description:
            "An available volunteer accepts your request."
    },
    {
        id: 3,
        title: "Receive support",
        description:
            "Share your camera and receive real-time visual guidance."
    }
];

const examples = [
    "Reading product labels and expiration dates",
    "Identifying objects and colors",
    "Finding misplaced items",
    "Reading signs and printed information",
    "Understanding visual information in everyday situations"
];

export default function Information() {
    return (
        <div className="information-page container">

            <section className="information-intro">

                <p className="eyebrow">
                    Get to know us
                </p>

                <h1>About Visora</h1>

                <p>
                    Visora is a web application designed to connect
                    blind and low-vision individuals with volunteers
                    who provide visual assistance through live
                    video calls.
                </p>

                <p>
                    Our goal is to make everyday life more
                    accessible, independent and inclusive
                    through human connection and technology.
                </p>

            </section>

            <section className="information-section">

                <h2>How it works</h2>

                <div className="steps">

                    {steps.map((step) => (
                        <article
                            className="step-card"
                            key={step.id}
                        >
                            <span className="step-number">
                                {step.id}
                            </span>

                            <h3>{step.title}</h3>

                            <p>{step.description}</p>
                        </article>
                    ))}

                </div>

            </section>

            <section className="information-section information-card">

                <h2>What can Visora help with?</h2>

                <p>
                    Volunteers can provide visual assistance
                    in a variety of everyday situations.
                </p>

                <ul>
                    {examples.map((example) => (
                        <li key={example}>
                            {example}
                        </li>
                    ))}
                </ul>

            </section>

            <section className="information-section information-card">

                <h2>Accessibility</h2>

                <p>
                    Visora is designed with accessibility
                    as a core priority.
                </p>

                <ul>
                    <li>Keyboard-friendly navigation</li>

                    <li>Screen reader-compatible content</li>

                    <li>Large, clearly labeled buttons</li>

                    <li>High-contrast text and interface elements</li>

                    <li>No registration required to receive assistance</li>
                </ul>

                <h3>Keyboard navigation</h3>

                <p>
                    Use Tab to move between interactive elements,
                    Shift and Tab to move backwards, and Enter
                    to activate a selected link or button.
                </p>

                <p>
                    Screen readers can also help you navigate
                    headings and read page content aloud.
                </p>

            </section>

            <section className="information-section information-card">

                <h2>Privacy and safety</h2>

                <ul>
                    <li>
                        Assistance seekers do not need to provide
                        personal information or create an account.
                    </li>

                    <li>
                        Volunteers must create an account before
                        providing assistance.
                    </li>

                    <li>
                        Camera and microphone access requires
                        your permission.
                    </li>

                    <li>
                        You can end a call at any time.
                    </li>

                    <li>
                        Avoid sharing passwords, banking details
                        or other sensitive personal information.
                    </li>
                </ul>

                <p className="safety-notice">
                    Visora is not an emergency service and should
                    not be used as a substitute for professional
                    medical assistance or safe mobility guidance.
                </p>

            </section>

            <section className="information-section information-card">

                <h2>Become a volunteer</h2>

                <p>
                    As a Visora volunteer, you can help blind
                    and low-vision individuals by describing
                    what you see through a live video call.
                </p>

                <p>
                    Volunteers can choose when they are available
                    and accept assistance requests according
                    to their availability.
                </p>

                <Link
                    to="/register"
                    className="btn btn-outline"
                >
                    Join as a volunteer
                </Link>

            </section>

            <section className="information-actions">

                <h2>Need visual assistance?</h2>

                <Link
                    to="/request"
                    className="btn btn-primary assistance-btn"
                >
                    Request assistance
                </Link>

            </section>

            <p className="project-note">
                Visora is a university web application
                development project and is currently
                a prototype under development.
            </p>

        </div>
    );
}