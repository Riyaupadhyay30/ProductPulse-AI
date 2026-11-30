import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Signup.css";

function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/api/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password: password,
        }),
      });

      const data = await response.json();

      if (response.ok && data.status === "success") {
        alert("Account created successfully! Please login.");
        navigate("/login");
      } else {
        setErrorMessage(
          data.message || "Signup failed. Please try again."
        );
      }
    } catch (error) {
      console.error("Signup Error:", error);

      setErrorMessage(
        "Unable to connect to the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pp-login-page signup-page">
      {/* SAME BACKGROUND GLOWS AS LOGIN */}
      <div className="pp-login-glow pp-glow-peach"></div>
      <div className="pp-login-glow pp-glow-lavender"></div>
      <div className="pp-login-glow pp-glow-pink"></div>

      {/* SAME HEADER AS LOGIN */}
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
                fill="url(#ppSignupLogoGradient)"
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
                  id="ppSignupLogoGradient"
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

      {/* SIGNUP MAIN AREA */}
      <main className="signup-main">
        {/* LEFT BRAND CONTENT */}
        <section className="signup-brand">
          <div className="signup-brand-top">
            <p className="signup-tag">START YOUR JOURNEY</p>

            <h2>
              Turn customer feedback into{" "}
              <span>better decisions.</span>
            </h2>

            <p className="signup-description">
              Discover customer needs and build products people love.
            </p>
          </div>
        </section>

        {/* RIGHT SIGNUP FORM */}
        <section className="signup-form-section">
          <div className="signup-form-wrapper">
            <div className="signup-form-heading">
              <div className="signup-label">
                <span className="signup-welcome-dot"></span>
                GET STARTED
              </div>

              <h2>Create your account</h2>

              <p className="signup-subtitle">
                Join ProductPulse today.
              </p>
            </div>

            <form className="signup-form" onSubmit={handleSubmit}>
              {/* FULL NAME */}
              <div className="signup-form-group">
                <label htmlFor="signup-name">Full Name</label>

                <input
                  id="signup-name"
                  type="text"
                  placeholder="Enter your name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              {/* EMAIL */}
              <div className="signup-form-group">
                <label htmlFor="signup-email">Email Address</label>

                <input
                  id="signup-email"
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {/* PASSWORD WITH EYE ICON */}
              <div className="signup-form-group">
                <label htmlFor="signup-password">Password</label>

                <div className="signup-password-wrapper">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create password"
                    autoComplete="new-password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="signup-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 3L21 21M10.6 10.6A2 2 0 0013.4 13.4M9.9 5.2A10.7 10.7 0 0112 5C17 5 20.5 9 22 12C21.3 13.4 20.2 14.7 18.8 15.8M6.2 6.2C4.2 7.5 2.7 9.5 2 12C3.5 15 7 19 12 19C13.5 19 14.8 18.7 16 18"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M2 12C3.5 9 7 5 12 5S20.5 9 22 12C20.5 15 17 19 12 19S3.5 15 2 12Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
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

              {/* CONFIRM PASSWORD WITH EYE ICON */}
              <div className="signup-form-group">
                <label htmlFor="signup-confirm-password">
                  Confirm Password
                </label>

                <div className="signup-password-wrapper">
                  <input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="signup-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 3L21 21M10.6 10.6A2 2 0 0013.4 13.4M9.9 5.2A10.7 10.7 0 0112 5C17 5 20.5 9 22 12C21.3 13.4 20.2 14.7 18.8 15.8M6.2 6.2C4.2 7.5 2.7 9.5 2 12C3.5 15 7 19 12 19C13.5 19 14.8 18.7 16 18"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M2 12C3.5 9 7 5 12 5S20.5 9 22 12C20.5 15 17 19 12 19S3.5 15 2 12Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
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

              {/* ERROR MESSAGE */}
              {errorMessage && (
                <p
                  style={{
                    color: "#ff9aab",
                    fontSize: "12px",
                    margin: "0",
                    lineHeight: "1.5",
                  }}
                  role="alert"
                >
                  {errorMessage}
                </p>
              )}

              {/* CREATE ACCOUNT BUTTON */}
              <button
                type="submit"
                className="signup-submit-btn"
                disabled={loading}
              >
                <span>
                  {loading ? "Creating Account..." : "Create Account"}
                </span>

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

            {/* SIGN IN DIVIDER */}
            <div className="signup-login-divider">
              <span></span>
              <p>ALREADY A MEMBER?</p>
              <span></span>
            </div>

            {/* SIGN IN LINK */}
            <p className="signup-login-link">
              Already have an account?{" "}
              <Link to="/login">Sign In</Link>
            </p>
          </div>
        </section>
      </main>

      {/* SAME FOOTER AS LOGIN */}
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

export default Signup;