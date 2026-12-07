// src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from "react-router-dom";
import { getSession, getRole } from "../utils/session";

/**
 * Client-side route guard. This only controls what the UI shows; the backend
 * must still reject requests without a valid token for the right role.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation();
  const session = getSession();

  if (!session) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  const role = getRole(session);
  if (requiredRole && role !== requiredRole) {
    return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  return children;
}
