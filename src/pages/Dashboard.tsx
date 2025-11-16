// src/pages/Dashboard.tsx
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import { useEffect } from "react";

export default function Dashboard() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        navigate("/auth", { replace: true });
      } else {
        // for this demo send everyone to operator dashboard
        navigate("/dashboard/operator", { replace: true });
      }
    }
  }, [isLoading, isAuthenticated, navigate]);

  // While deciding / redirecting, show a minimal loader
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="text-white">Loading...</div>
    </div>
  );
}
