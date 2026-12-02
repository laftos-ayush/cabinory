
import { useState } from "react";
import { verifyPasswordResetCode, confirmPasswordReset } from "firebase/auth";
import { auth } from "../firebase/config";

function ResetPassword({ oobCode, onBackToLogin }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleReset(e) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await verifyPasswordResetCode(auth, oobCode);
      await confirmPasswordReset(auth, oobCode, password);
      setSuccess(true);
    } catch (err) {
      console.error("Password reset error:", err);

      if (err.code === "auth/expired-action-code") {
        setError("This reset link has expired. Please request a new one.");
      } else if (err.code === "auth/invalid-action-code") {
        setError("This reset link is invalid or has already been used.");
      } else if (err.code === "auth/weak-password") {
        setError("Password must contain at least 8 characters.");
      } else {
        setError("Could not reset your password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "#f1f5f9",
      fontFamily: "Arial, sans-serif",
      padding: "20px"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        background: "#ffffff",
        padding: "40px",
        borderRadius: "16px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
      }}>
        <h1 style={{
          color: "#1d4ed8",
          textAlign: "center",
          marginBottom: "10px"
        }}>
          CABINORY.
        </h1>

        {success ? (
          <>
            <h2>Password Reset Successful!</h2>
            <p>Your password has been changed successfully.</p>
            <button
              onClick={onBackToLogin}
              style={buttonStyle}
            >
              Return to Login
            </button>
          </>
        ) : (
          <>
            <h2>Set New Password</h2>
            <p style={{ color: "#64748b", lineHeight: 1.6 }}>
              Enter your new password below.
            </p>

            <form onSubmit={handleReset}>
              <label>New Password</label>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                style={inputStyle}
                placeholder="Minimum 8 characters"
              />

              <label>Confirm New Password</label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                style={inputStyle}
                placeholder="Enter password again"
              />

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "12px 0 20px"
              }}>
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                />
                Show password
              </label>

              {error && (
                <p style={{
                  color: "#dc2626",
                  background: "#fef2f2",
                  padding: "12px",
                  borderRadius: "8px"
                }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={buttonStyle}
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "13px",
  margin: "9px 0 20px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  fontSize: "15px",
  boxSizing: "border-box"
};

const buttonStyle = {
  width: "100%",
  padding: "14px",
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "8px",
  fontSize: "15px",
  fontWeight: "bold",
  cursor: "pointer",
  marginTop: "15px"
};

export default ResetPassword;
