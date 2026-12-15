
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  allowedRoles
}) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    if (role === "owner" || role === "admin") {
      return <Navigate to="/admin" replace />;
    }

    if (role === "provider") {
      return <Navigate to="/provider-dashboard" replace />;
    }

    return <Navigate to="/customer" replace />;
  }

  return children;
}
