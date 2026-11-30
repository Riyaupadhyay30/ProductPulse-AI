import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(
    localStorage.getItem("pp_remember_email") !== null
  );

  const [email, setEmail] = useState(
    localStorage.getItem("pp_remember_email") || ""
  );
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password,
        }),
      });

      const data = await response.json();

      if (response.ok && data.status === "success") {
        if (rememberMe) {
          localStorage.setItem(
            "pp_remember_email",
            email.trim().toLowerCase()
          );
        } else {
          localStorage.removeItem("pp_remember_email");
        }

        // ==========================================
        // FIX: SAVE USER SESSION IN LOCAL STORAGE
        // ==========================================
        const loggedInUser = data.user;

        localStorage.setItem(
          "pp_user",
          JSON.stringify(loggedInUser)
        );

        const userId =
          loggedInUser?.id || loggedInUser?.user_id;

        if (userId) {
          localStorage.setItem("pp_user_id", String(userId));
        }

        setSuccessMessage(
          data.message || "Login successful! Welcome to ProductPulse."
        );

        setPassword("");

        // Navigate to Dashboard after successful login
        navigate("/dashboard", {
          replace: true,
          state: {
            user: loggedInUser,
            welcomeMessage:
              data.message || "Welcome back to ProductPulse!",
          },
        });
      } else {
        setErrorMessage(
          data.message || "Invalid email or password. Please try again."
        );
      }
    } catch (error) {
      console.error("Login Error:", error);

      setErrorMessage(
        "Unable to connect to the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pp-login-page">
      {/* Background Glow */}
      <div className="pp-login-glow pp-glow-peach"></div>
      <div className="pp-login-glow pp-glow-lavender"></div>
      <div className="pp-login-glow pp-glow-pink"></div>

      {/* HEADER */}
      <header className="pp-page-header">
        <div className="pp-login-brand">
          <div className="pp-brand-logo">
            <svg viewBox="0 0 48 48" fill="none">
              <rect
                x="3"
                y="3"
                width="42"
                height="42"
                rx="14"
                fill="url(#ppLogoGradient)"
              />
              <path
                d="M14 31V17H22.5C27 17 30 19.5 30 23.5C30 27.5 27 30 22.5 30H19V31H14Z"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M31 14L33 18L37 20L33 22L31 26L29 22L25 20L29 18L31 14Z"
                fill="white"
              />
              <defs>
                <linearGradient
                  id="ppLogoGradient"
                  x1="3"
                  y1="3"
                  x2="45"
                  y2="45"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#D9A5E8" />
                  <stop offset="1" stopColor="#8B6CF6" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <span className="pp-brand-name">
            Product<span>Pulse</span>
            <sup> AI</sup>
          </span>
        </div>
      </header>

      {/* CENTER LOGIN AREA */}
      <main className="pp-login-main">
        <div className="pp-login-card">
          <div className="pp-login-card-content">
            {/* Heading */}
            <div className="pp-login-heading">
              <div className="pp-welcome-label">
                <span className="pp-welcome-dot"></span>
                WELCOME BACK
              </div>

              <h1>Sign in</h1>
              <p>Enter your credentials to continue.</p>
            </div>

            {/* Login Form */}
            <form className="pp-login-form" onSubmit={handleSubmit}>
              {/* Email */}
              <div className="pp-form-group">
                <label htmlFor="pp-email">Email address</label>

                <div className="pp-input-wrap">
                  <svg
                    className="pp-input-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M4 7L12 13L20 7"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <input
                    id="pp-email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="pp-form-group">
                <label htmlFor="pp-password">Password</label>

                <div className="pp-input-wrap">
                  <svg
                    className="pp-input-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <rect
                      x="4"
                      y="10"
                      width="16"
                      height="11"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M8 10V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V10"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 14V17"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>

                  <input
                    id="pp-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  {/* Eye Button */}
                  <button
                    type="button"
                    className="pp-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 3L21 21"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M10.6 10.6A2 2 0 0013.4 13.4"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9.9 5.2A10.8 10.8 0 0112 5C17 5 20.5 9 22 12C21.4 13.2 20.5 14.4 19.3 15.4M6.2 6.2C4.3 7.5 2.9 9.6 2 12C3.5 15 7 19 12 19C13.7 19 15.2 18.6 16.5 17.8"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M2 12C3.5 9 7 5 12 5C17 5 20.5 9 22 12C20.5 15 17 19 12 19C7 19 3.5 15 2 12Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me / Forgot Password */}
              <div className="pp-login-options">
                <label className="pp-remember-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="pp-custom-checkbox"></span>
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="pp-forgot-link"
                  onClick={() =>
                    alert(
                      "Password reset will be available once the backend is connected."
                    )
                  }
                >
                  Forgot password?
                </button>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <p
                  role="alert"
                  style={{
                    color: "#ff9aab",
                    fontSize: "12px",
                    margin: "0",
                    lineHeight: "1.5",
                  }}
                >
                  {errorMessage}
                </p>
              )}

              {/* Success Message */}
              {successMessage && (
                <p
                  role="status"
                  style={{
                    color: "#8de8bd",
                    fontSize: "12px",
                    margin: "0",
                    lineHeight: "1.5",
                  }}
                >
                  {successMessage}
                </p>
              )}

              {/* Sign In */}
              <button
                type="submit"
                className="pp-signin-btn"
                disabled={loading}
              >
                <span>{loading ? "Signing in..." : "Sign in"}</span>

                {!loading && (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 12H19M13 6L19 12L13 18"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </form>

            {/* Create Account */}
            <div className="pp-login-divider">
              <span></span>
              <p>NEW TO PRODUCTPULSE?</p>
              <span></span>
            </div>

            <div className="pp-create-account">
              <span>Don't have an account?</span>
              <Link to="/signup">Create account</Link>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="pp-page-footer">
        <span>© 2026 All Rights Reserved</span>
        <span className="pp-footer-divider"></span>
        <span>
          By <strong>Riya Upadhyay</strong>
        </span>
      </footer>
    </div>
  );
}