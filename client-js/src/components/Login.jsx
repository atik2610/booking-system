
import { useState } from "react";
import { loginUser } from "../services/authService";
import CreateEvent from "./CreateEvent";

function Login() {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");

    setIsLoggedIn(false);
    setError("");
    setSuccess("");
    setFormData({
      username: "",
      password: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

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

      // Store JWT tokens for authenticated API requests.
      localStorage.setItem("accessToken", data.access);
      localStorage.setItem("refreshToken", data.refresh);

      setSuccess("Login successful!");

      setFormData({
        username: "",
        password: "",
      });

      setIsLoggedIn(true);
    } catch (err) {
      setError(
        err.detail ||
        err.non_field_errors?.[0] ||
        "Invalid username or password."
      );
    } finally {
      setLoading(false);
    }
  };

  // Show event creation page after successful login.
  if (isLoggedIn) {
    return <CreateEvent onLogout={handleLogout} />;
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

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          {success && (
            <div className="login-success">
              {success}
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="login-footer">
          Don't have an account? Register to get started.
        </p>
      </div>
    </div>
  );
}

export default Login;
