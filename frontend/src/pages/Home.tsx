import { Link } from "react-router";

export default function Home() {
    return (
        <section className="home-page">

            <h1 className="sr-only">
                Visora — Visual assistance
            </h1>

            <Link
                to="/request"
                className="btn btn-primary assistance-btn"
            >
                Request assistance
            </Link>

        </section>
    );
}