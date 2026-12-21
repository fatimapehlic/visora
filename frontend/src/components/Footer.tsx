const currentYear = new Date().getFullYear();

export default function Footer() {
    return (
        <footer className="footer">
            <p>
                Visora — Building a more accessible world.
            </p>

            <p>
                &copy; {currentYear} Visora
            </p>
        </footer>
    );
}