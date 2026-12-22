import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { useAuth } from "../contexts/AuthContext";

type RequireVolunteerProps = {
    children: ReactNode;
};

export default function RequireVolunteer({
    children
}: RequireVolunteerProps) {

    const { user, loading } = useAuth();

    if (loading) {
        return (
            <p className="loading-message" role="status">
                Loading your account...
            </p>
        );
    }

    if (!user || user.isAnonymous) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}