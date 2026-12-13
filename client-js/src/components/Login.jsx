
import { useState } from "react";
import { loginUser } from "../services/authService";
import EventDashboard from "./EventDashboard";
import Register from "./Register";
import CreateEvent from "./CreateEvent";

function Login() {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [screen, setScreen] = useState("login");
  const [dashboardVersion, setDashboardVersion] = useState(0);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");

    setIsLoggedIn(false);
    setIsAdmin(false);
    setScreen("login");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.username.trim() || !formData.password) {
      setError("Please enter both username and password.");
      return;
    }

    try {
      setLoading(true);

      const data = await loginUser({
        username: formData.username.trim(),
        password: formData.password,
      });

      localStorage.setItem("accessToken", data.access);
      localStorage.setItem("refreshToken", data.refresh);

      // Fetch the logged-in user's details, including admin status.
      const profileResponse = await fetch("/api/auth/me/", {
        headers: {
          Authorization: `Bearer ${data.access}`,
        },
      });

      const profile = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          profile.detail || "Unable to retrieve user information."
        );
      }

      setIsAdmin(Boolean(profile.is_staff));
      setIsLoggedIn(true);
      setScreen("dashboard");

      setFormData({
        username: "",
        password: "",
      });
    } catch (err) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");

      setError(
        err.detail ||
        err.message ||
        err.non_field_errors?.[0] ||
        "Invalid username or password."
      );
    } finally {
      setLoading(false);
    }
  };

  if (isLoggedIn) {
    if (screen === "create-event" && isAdmin) {
      return (
        <CreateEvent
          onLogout={handleLogout}
          onBack={() => setScreen("dashboard")}
          onCreated={() => {
            setDashboardVersion((prev) => prev + 1);
            setScreen("dashboard");
          }}
        />
      );
    }

    return (
      <EventDashboard
        key={dashboardVersion}
        onLogout={handleLogout}
        isAdmin={isAdmin}
        onCreateEvent={
          isAdmin ? () => setScreen("create-event") : undefined
        }
      />
    );
  }

  if (screen === "register") {
    return (
      <Register
        onLoginClick={() => {
          setScreen("login");
          setError("");
        }}
      />
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome Back</h1>

        <p className="login-subtitle">
          Login to your Event Booking account
        </p>

        <form onSubmit={handleSubmit}>
          <div className="login-form-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              placeholder="Enter your username"
              value={formData.username}
              onChange={handleChange}
              autoComplete="username"
              required
            />
          </div>

          <div className="login-form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="login-footer">
          Don't have an account?{" "}
          <button
            type="button"
            className="text-button"
            onClick={() => setScreen("register")}
          >
            Register
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;
