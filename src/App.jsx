
import { useEffect, useRef, useState } from "react";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  updateProfile,
  deleteUser,
  getAdditionalUserInfo,
  linkWithCredential,
} from "firebase/auth";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "./firebase/config";

import AdminDashboard from "./pages/AdminDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ResetPassword from "./pages/ResetPassword";

// ==========================================
// GOOGLE LOGO
// ==========================================

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width="22"
      height="22"
      aria-label="Google"
      role="img"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.47 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91C44.28 37.89 46.98 31.73 46.98 24.55z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.91-5.89l-7.62-5.91c-2.13 1.43-4.86 2.28-8.29 2.28-6.26 0-11.57-4.22-13.47-9.89l-7.97 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  const urlParams = new URLSearchParams(window.location.search);

  const mode = urlParams.get("mode");
  const oobCode = urlParams.get("oobCode");

  // LOGIN STATES

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [showForgotPassword, setShowForgotPassword] =
    useState(false);

  // REGISTRATION STATES

  const [authView, setAuthView] = useState("login");

  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showRegisterPassword, setShowRegisterPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  // Prevent authentication listener races.

  const authActionInProgress = useRef(false);

  // ==========================================
  // AUTH ERROR HELPER
  // ==========================================

  function getAuthErrorMessage(err) {
    switch (err.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Incorrect email or password.";

      case "auth/email-already-in-use":
        return "An account with this email already exists.";

      case "auth/weak-password":
        return "Password is too weak. Use at least 8 characters.";

      case "auth/invalid-email":
        return "Please enter a valid email address.";

      case "auth/too-many-requests":
        return "Too many attempts. Please try again later.";

      case "auth/network-request-failed":
        return "Network error. Check your internet connection.";

      case "auth/popup-closed-by-user":
        return "Google sign-in was cancelled.";

      case "auth/popup-blocked":
        return "Your browser blocked the Google sign-in popup.";

      case "auth/unauthorized-domain":
        return "This domain is not authorized for Google sign-in. Check Firebase Authentication settings.";

      case "permission-denied":
        return "Firestore denied access to your account profile. Check your Firestore Rules.";

      default:
        return err.message || "Something went wrong. Please try again.";
    }
  }

  // ==========================================
  // LOAD USER PROFILE
  // ==========================================

  async function loadUserProfile(firebaseUser) {
    const userSnapshot = await getDoc(
      doc(db, "users", firebaseUser.uid)
    );

    if (!userSnapshot.exists()) {
      throw new Error(
        "Your CABINORY account profile was not found."
      );
    }

    const userData = userSnapshot.data();
    const role = userData.role;

    if (role !== "admin" && role !== "student") {
      throw new Error(
        "Invalid account role. Contact the administrator."
      );
    }

    if (
      role === "student" &&
      userData.status === "Inactive"
    ) {
      throw new Error(
        "Your student account has been deactivated."
      );
    }

    setUser({
      uid: firebaseUser.uid,
      email: firebaseUser.email || userData.email,
      role,
    });

    return userData;
  }

  // ==========================================
  // CREATE ADMIN FIRESTORE PROFILE
  // ==========================================

  async function createAdminProfile(firebaseUser, name) {
    const cleanEmail = firebaseUser.email;

    if (!cleanEmail) {
      throw new Error(
        "Your account does not have a valid email address."
      );
    }

    await setDoc(
      doc(db, "users", firebaseUser.uid),
      {
        name:
          name ||
          firebaseUser.displayName ||
          cleanEmail.split("@")[0],

        email: cleanEmail,
        role: "admin",
        status: "Active",
        createdAt: serverTimestamp(),
      }
    );

    setUser({
      uid: firebaseUser.uid,
      email: cleanEmail,
      role: "admin",
    });
  }

  // ==========================================
  // RESTORE FIREBASE LOGIN SESSION
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        if (!isMounted) return;

        if (authActionInProgress.current) {
          return;
        }

        setAuthLoading(true);

        if (!firebaseUser) {
          setUser(null);
          setAuthLoading(false);
          return;
        }

        try {
          await loadUserProfile(firebaseUser);

        } catch (err) {
          console.error(
            "Session restoration error:",
            err
          );

          if (isMounted) {
            setUser(null);

            setError(
              err.message ||
              "Unable to restore your login session."
            );
          }

          await signOut(auth);

        } finally {
          if (isMounted) {
            setAuthLoading(false);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // ==========================================
  // EMAIL AND PASSWORD LOGIN
  // ==========================================

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setNotice("");
    setLoading(true);

    try {
      await setPersistence(
        auth,
        rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );

      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

    } catch (err) {
      console.error("Login error:", err);
      setError(getAuthErrorMessage(err));

    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // CREATE ADMIN ACCOUNT
  // ==========================================

  async function handleRegister(e) {
    e.preventDefault();

    setError("");
    setNotice("");

    const cleanName = registerName.trim();
    const cleanEmail = registerEmail.trim();

    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }

    if (registerPassword.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (registerPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setAuthLoading(true);

    authActionInProgress.current = true;

    let createdUser = null;
    let profileCreated = false;

    try {
      await setPersistence(
        auth,
        rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );

      const result = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        registerPassword
      );

      createdUser = result.user;

      await updateProfile(createdUser, {
        displayName: cleanName,
      });

      await createAdminProfile(
        createdUser,
        cleanName
      );

      profileCreated = true;

      setRegisterName("");
      setRegisterEmail("");
      setRegisterPassword("");
      setConfirmPassword("");

    } catch (err) {
      console.error(
        "Admin registration error:",
        err
      );

      if (
        createdUser &&
        !profileCreated &&
        auth.currentUser?.uid === createdUser.uid
      ) {
        try {
          await deleteUser(createdUser);
        } catch (deleteError) {
          console.error(
            "Registration cleanup error:",
            deleteError
          );
        }
      }

      setError(getAuthErrorMessage(err));

    } finally {
      authActionInProgress.current = false;

      setLoading(false);
      setAuthLoading(false);
    }
  }

  // ==========================================
  // GOOGLE LOGIN AND REGISTRATION
  // ==========================================

  async function handleGoogleLogin() {
    setError("");
    setNotice("");

    setLoading(true);
    setAuthLoading(true);

    authActionInProgress.current = true;

    let signedInUser = null;

    try {
      await setPersistence(
        auth,
        rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );

      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account",
      });

      const result = await signInWithPopup(
        auth,
        provider
      );

      signedInUser = result.user;

      const additionalInfo =
        getAdditionalUserInfo(result);

      if (additionalInfo?.isNewUser) {
        await createAdminProfile(
          signedInUser,
          signedInUser.displayName
        );

      } else {
        await loadUserProfile(signedInUser);
      }

    } catch (err) {
      console.error("Google login error:", err);

      if (
        err.code ===
        "auth/account-exists-with-different-credential"
      ) {
        const pendingCredential =
          GoogleAuthProvider.credentialFromError(err);

        const googleEmail =
          err.customData?.email?.toLowerCase();

        const enteredEmail = email.trim().toLowerCase();

        if (
          pendingCredential &&
          googleEmail &&
          googleEmail === enteredEmail &&
          password
        ) {
          try {
            const existingResult =
              await signInWithEmailAndPassword(
                auth,
                email.trim(),
                password
              );

            await linkWithCredential(
              existingResult.user,
              pendingCredential
            );

            await loadUserProfile(
              existingResult.user
            );

            setNotice(
              "Google sign-in has been linked to your existing CABINORY account."
            );

          } catch (linkError) {
            console.error(
              "Google account linking error:",
              linkError
            );

            setError(
              getAuthErrorMessage(linkError)
            );
          }

        } else {
          setError(
            "This Google email already has an account using another sign-in method. Enter that account's email and password in the login fields, then try Google sign-in again."
          );
        }

      } else {
        if (
          signedInUser &&
          auth.currentUser?.uid === signedInUser.uid &&
          !user
        ) {
          try {
            await signOut(auth);
          } catch (signOutError) {
            console.error(
              "Google sign-out error:",
              signOutError
            );
          }
        }

        setError(getAuthErrorMessage(err));
      }

    } finally {
      authActionInProgress.current = false;

      setLoading(false);
      setAuthLoading(false);
    }
  }

  // ==========================================
  // FORGOT PASSWORD
  // ==========================================

  async function handleForgotPassword(e) {
    if (e) e.preventDefault();

    setError("");
    setNotice("");

    if (!email.trim()) {
      setError(
        "Please enter your registered email address."
      );
      return;
    }

    setLoading(true);

    try {
      await sendPasswordResetEmail(
        auth,
        email.trim()
      );

      setNotice(
        "If a CABINORY account exists with this email, a password reset link has been sent. Please check your inbox."
      );

      setShowForgotPassword(false);

    } catch (err) {
      console.error(
        "Password reset error:",
        err
      );

      setError(getAuthErrorMessage(err));

    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function handleLogout() {
    try {
      await signOut(auth);

      setUser(null);
      setEmail("");
      setPassword("");

      setError("");
      setNotice("");

      setAuthView("login");
      setShowForgotPassword(false);

    } catch (err) {
      console.error("Logout error:", err);

      setError(
        "Unable to log out. Please try again."
      );
    }
  }

  // ==========================================
  // SWITCH LOGIN / REGISTRATION
  // ==========================================

  function switchAuthView(view) {
    setAuthView(view);

    setShowForgotPassword(false);

    setError("");
    setNotice("");

    setPassword("");
    setRegisterPassword("");
    setConfirmPassword("");
  }

  // ==========================================
  // PASSWORD RESET PAGE
  // ==========================================

  if (mode === "resetPassword" && oobCode) {
    return (
      <ResetPassword
        oobCode={oobCode}
        onBackToLogin={() => {
          window.location.href = window.location.origin;
        }}
      />
    );
  }

  // ==========================================
  // SESSION LOADING
  // ==========================================

  if (authLoading) {
    return (
      <div className="cabinory-loading">
        <style>{`
          * {
            box-sizing: border-box;
          }

          html, body, #root {
            margin: 0;
            min-height: 100%;
            width: 100%;
          }

          .cabinory-loading {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            gap: 18px;
            background:
              radial-gradient(circle at 15% 15%, #e0f2fe 0, transparent 32%),
              radial-gradient(circle at 85% 85%, #dbeafe 0, transparent 35%),
              #f7faff;
            color: #64748b;
            font-family: Arial, sans-serif;
          }

          .loading-brand {
            font-size: 30px;
            font-weight: 900;
            letter-spacing: 2px;
            color: #172554;
          }

          .loading-brand span {
            color: #06b6d4;
          }

          .loading-spinner {
            width: 34px;
            height: 34px;
            border: 3px solid #dbeafe;
            border-top-color: #2563eb;
            border-radius: 50%;
            animation: cabinory-spin 0.8s linear infinite;
          }

          @keyframes cabinory-spin {
            to { transform: rotate(360deg); }
          }

          @media (prefers-reduced-motion: reduce) {
            .loading-spinner {
              animation: none;
            }
          }
        `}</style>

        <div className="loading-brand">
          CABINORY<span>.</span>
        </div>

        <div className="loading-spinner" />

        <div>Restoring your session...</div>
      </div>
    );
  }

  // ==========================================
  // DASHBOARD ROUTING
  // ==========================================

  if (user) {
    if (user.role === "admin") {
      return (
        <AdminDashboard
          email={user.email}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <StudentDashboard
        uid={user.uid}
        email={user.email}
        onLogout={handleLogout}
      />
    );
  }

  // ==========================================
  // LOGIN / REGISTRATION PAGE
  // ==========================================

  return (
    <div className="login-page">
      <style>{`

        /* =====================================
           GLOBAL RESET
        ===================================== */

        * {
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          padding: 0;
          width: 100%;
          min-width: 320px;
          min-height: 100%;
        }

        #root {
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 0;
          text-align: initial;
        }

        button,
        input {
          font-family: inherit;
        }

        button {
          -webkit-tap-highlight-color: transparent;
        }

        /* =====================================
           MAIN LOGIN BACKGROUND
        ===================================== */

        .login-page {
          --primary: #2563eb;
          --primary-dark: #1d4ed8;
          --cyan: #06b6d4;
          --heading: #172554;
          --body-text: #475569;
          --muted: #64748b;
          --border: #e2e8f0;

          min-height: 100vh;
          width: 100%;
          display: flex;
          position: relative;
          overflow: hidden;
          background: #f6f9ff;
          color: var(--heading);
          font-family: Arial, Helvetica, sans-serif;
        }

        .login-page::before {
          content: "";
          position: absolute;
          width: 520px;
          height: 520px;
          top: -260px;
          right: -170px;
          border-radius: 50%;
          background: rgba(6, 182, 212, 0.055);
          pointer-events: none;
        }

        .login-page::after {
          content: "";
          position: absolute;
          width: 480px;
          height: 480px;
          bottom: -280px;
          left: 25%;
          border-radius: 50%;
          background: rgba(37, 99, 235, 0.045);
          pointer-events: none;
        }

        /* =====================================
           LEFT BRAND PANEL
        ===================================== */

        .brand-panel {
          width: 48%;
          min-height: 100vh;
          padding: 42px clamp(35px, 6vw, 95px);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background:
            radial-gradient(
              circle at 75% 15%,
              rgba(6, 182, 212, 0.10),
              transparent 28%
            ),
            linear-gradient(
              145deg,
              #f0f7ff 0%,
              #eaf3ff 48%,
              #eefaff 100%
            );
          border-right: 1px solid #e4edfa;
          animation: brand-enter 0.8s ease both;
        }

        .brand-panel::before {
          content: "";
          position: absolute;
          width: 600px;
          height: 600px;
          top: 17%;
          right: -340px;
          border: 1px solid rgba(37, 99, 235, 0.12);
          border-radius: 50%;
          z-index: -1;
          animation: orbit-slow 35s linear infinite;
        }

        .brand-panel::after {
          content: "";
          position: absolute;
          width: 460px;
          height: 460px;
          bottom: -190px;
          left: -240px;
          border: 1px solid rgba(6, 182, 212, 0.16);
          border-radius: 50%;
          z-index: -1;
        }

        .brand-logo,
        .mobile-logo {
          width: fit-content;
          color: #172554;
          font-size: 28px;
          font-weight: 900;
          letter-spacing: 2px;
          position: relative;
          z-index: 2;
        }

        .brand-logo span,
        .mobile-logo span {
          color: #06b6d4;
        }

        .brand-content {
          max-width: 570px;
          width: 100%;
          margin: 35px auto;
          position: relative;
          z-index: 2;
          animation: content-enter 0.85s 0.12s ease both;
        }

        .brand-eyebrow {
          width: fit-content;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 9px 14px;
          margin-bottom: 22px;
          color: #1d4ed8;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(191, 219, 254, 0.9);
          border-radius: 100px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.35px;
          box-shadow: 0 5px 18px rgba(37, 99, 235, 0.045);
        }

        .brand-eyebrow-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #06b6d4;
          box-shadow: 0 0 0 4px rgba(6, 182, 212, 0.13);
          animation: dot-pulse 2s ease-in-out infinite;
        }

        .brand-content h1 {
          margin: 0 0 19px;
          color: #172554;
          font-size: clamp(36px, 4.2vw, 57px);
          font-weight: 850;
          letter-spacing: -2.2px;
          line-height: 1.12;
        }

        .brand-content h1 span {
          display: block;
          background: linear-gradient(
            95deg,
            #2563eb,
            #0891b2
          );
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
        }

        .brand-content > p {
          max-width: 460px;
          color: #64748b;
          font-size: 15px;
          line-height: 1.85;
          margin: 0;
        }

        /* =====================================
           DECORATIVE DASHBOARD PREVIEW
        ===================================== */

        .lab-art {
          position: relative;
          width: 100%;
          margin-top: 42px;
          padding: 0 5px 15px;
          perspective: 1000px;
        }

        .preview-window {
          position: relative;
          width: 100%;
          max-width: 510px;
          margin: 0 auto;
          padding: 15px;
          border: 1px solid rgba(255, 255, 255, 0.95);
          border-radius: 19px;
          background: rgba(255, 255, 255, 0.72);
          box-shadow:
            0 25px 60px rgba(37, 99, 235, 0.10),
            0 5px 18px rgba(15, 23, 42, 0.035);
          backdrop-filter: blur(18px);
          transform: rotateX(2deg) rotateY(-3deg);
          animation: preview-float 5s ease-in-out infinite;
        }

        .preview-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 2px 13px;
          border-bottom: 1px solid #eaf0f8;
        }

        .preview-dots {
          display: flex;
          gap: 5px;
        }

        .preview-dots span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #bfdbfe;
        }

        .preview-dots span:nth-child(2) {
          background: #a5f3fc;
        }

        .preview-dots span:nth-child(3) {
          background: #c7d2fe;
        }

        .preview-label {
          color: #94a3b8;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .preview-body {
          display: grid;
          grid-template-columns: 62px 1fr;
          gap: 13px;
          padding-top: 14px;
        }

        .preview-sidebar {
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding: 6px 7px;
          border-radius: 10px;
          background: #f1f6ff;
        }

        .preview-sidebar span {
          height: 7px;
          border-radius: 10px;
          background: #dbeafe;
        }

        .preview-sidebar span:nth-child(2) {
          background: #93c5fd;
        }

        .preview-sidebar span:nth-child(3) {
          width: 65%;
        }

        .preview-sidebar span:nth-child(4) {
          width: 82%;
        }

        .preview-sidebar span:nth-child(5) {
          width: 50%;
        }

        .preview-main {
          min-width: 0;
        }

        .preview-main-heading {
          width: 42%;
          height: 9px;
          margin-bottom: 12px;
          border-radius: 10px;
          background: #bfdbfe;
        }

        .preview-kpis {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        .preview-kpi {
          height: 42px;
          padding: 8px;
          border-radius: 8px;
          background: #eff6ff;
        }

        .preview-kpi:nth-child(2) {
          background: #ecfeff;
        }

        .preview-kpi:nth-child(3) {
          background: #eef2ff;
        }

        .preview-kpi span {
          display: block;
          width: 45%;
          height: 4px;
          margin-bottom: 6px;
          border-radius: 10px;
          background: #bfdbfe;
        }

        .preview-kpi strong {
          display: block;
          width: 70%;
          height: 8px;
          border-radius: 10px;
          background: #60a5fa;
        }

        .preview-kpi:nth-child(2) strong {
          background: #22d3ee;
        }

        .preview-kpi:nth-child(3) strong {
          background: #818cf8;
        }

        .preview-chart {
          height: 67px;
          display: flex;
          align-items: flex-end;
          justify-content: space-around;
          gap: 8px;
          margin-top: 11px;
          padding: 10px 13px 0;
          overflow: hidden;
          border: 1px solid #edf2fa;
          border-radius: 9px;
          background: linear-gradient(
            180deg,
            #ffffff,
            #f8fbff
          );
        }

        .preview-chart span {
          width: 11%;
          min-height: 12px;
          border-radius: 4px 4px 0 0;
          background: linear-gradient(
            180deg,
            #38bdf8,
            #2563eb
          );
          animation: chart-grow 1.5s ease both;
          transform-origin: bottom;
        }

        .preview-chart span:nth-child(1) {
          height: 35%;
        }

        .preview-chart span:nth-child(2) {
          height: 58%;
          animation-delay: 0.08s;
        }

        .preview-chart span:nth-child(3) {
          height: 45%;
          animation-delay: 0.16s;
        }

        .preview-chart span:nth-child(4) {
          height: 82%;
          animation-delay: 0.24s;
        }

        .preview-chart span:nth-child(5) {
          height: 65%;
          animation-delay: 0.32s;
        }

        .preview-chart span:nth-child(6) {
          height: 95%;
          animation-delay: 0.4s;
        }

        .floating-chip {
          position: absolute;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 13px;
          border: 1px solid rgba(255, 255, 255, 0.95);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.92);
          color: #334155;
          font-size: 10px;
          font-weight: 700;
          box-shadow: 0 10px 25px rgba(37, 99, 235, 0.11);
          backdrop-filter: blur(10px);
          z-index: 3;
        }

        .floating-chip-icon {
          display: flex;
          width: 24px;
          height: 24px;
          align-items: center;
          justify-content: center;
          border-radius: 7px;
          background: #eff6ff;
          color: #2563eb;
          font-size: 12px;
        }

        .floating-chip-one {
          top: 12px;
          right: -7px;
          animation: chip-float 4.5s ease-in-out infinite;
        }

        .floating-chip-two {
          bottom: 1px;
          left: -7px;
          animation: chip-float 5s 0.8s ease-in-out infinite;
        }

        .brand-footer {
          color: #94a3b8;
          font-size: 11px;
          letter-spacing: 0.35px;
          position: relative;
          z-index: 2;
        }

        /* =====================================
           RIGHT FORM PANEL
        ===================================== */

        .form-panel {
          width: 52%;
          min-height: 100vh;
          padding: 45px clamp(30px, 6vw, 90px);
          display: flex;
          justify-content: center;
          align-items: center;
          position: relative;
          z-index: 1;
          background: rgba(255, 255, 255, 0.88);
          animation: form-enter 0.75s ease both;
        }

        .login-card {
          width: 100%;
          max-width: 445px;
          margin: auto;
          padding: 10px 0;
          animation: card-enter 0.7s 0.12s ease both;
        }

        .mobile-logo {
          display: none;
          margin-bottom: 36px;
        }

        .form-eyebrow {
          margin-bottom: 12px;
          color: #2563eb;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .form-heading {
          margin: 0 0 10px;
          color: #172554;
          font-size: clamp(28px, 3vw, 35px);
          font-weight: 850;
          letter-spacing: -1.2px;
          line-height: 1.2;
        }

        .form-subtitle {
          margin: 0 0 28px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.75;
        }

        /* =====================================
           ACCESS LABEL
        ===================================== */

        .role-labels {
          display: flex;
          gap: 10px;
          margin-bottom: 25px;
        }

        .role-label {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 11px 14px;
          border: 1px solid #dbeafe;
          border-radius: 11px;
          background: linear-gradient(
            110deg,
            #eff6ff,
            #ecfeff
          );
          color: #1d4ed8;
          font-size: 12px;
          font-weight: 700;
        }

        /* =====================================
           FORM FIELDS
        ===================================== */

        .field-label {
          display: block;
          margin-bottom: 9px;
          color: #334155;
          font-size: 12px;
          font-weight: 750;
          letter-spacing: 0.1px;
        }

        .input-field {
          display: block;
          width: 100%;
          min-height: 51px;
          margin: 0 0 20px;
          padding: 14px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 11px;
          outline: none;
          background: #f9fbff;
          color: #172554;
          font-size: 14px;
          transition:
            border-color 0.22s ease,
            box-shadow 0.22s ease,
            background 0.22s ease,
            transform 0.22s ease;
        }

        .input-field::placeholder {
          color: #a0aec0;
        }

        .input-field:hover {
          border-color: #bfdbfe;
          background: #ffffff;
        }

        .input-field:focus {
          border-color: #60a5fa;
          background: #ffffff;
          box-shadow:
            0 0 0 4px rgba(37, 99, 235, 0.09),
            0 4px 12px rgba(37, 99, 235, 0.035);
        }

        .password-wrap {
          position: relative;
        }

        .password-wrap .input-field {
          padding-right: 75px;
        }

        .show-password {
          position: absolute;
          top: 15px;
          right: 13px;
          padding: 3px;
          border: none;
          background: none;
          color: #2563eb;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .show-password:hover {
          color: #0891b2;
        }

        /* =====================================
           REMEMBER AND FORGOT PASSWORD
        ===================================== */

        .form-options {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 0 0 23px;
          font-size: 12px;
        }

        .remember-label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #64748b;
          cursor: pointer;
          user-select: none;
        }

        .remember-label input {
          width: 15px;
          height: 15px;
          margin: 0;
          accent-color: #2563eb;
          cursor: pointer;
        }

        .forgot-link {
          padding: 0;
          border: none;
          background: none;
          color: #2563eb;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition:
            color 0.2s ease,
            transform 0.2s ease;
        }

        .forgot-link:hover {
          color: #0891b2;
          transform: translateX(2px);
        }

        /* =====================================
           PRIMARY BUTTON
        ===================================== */

        .login-button {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          min-height: 53px;
          padding: 15px 20px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(
            105deg,
            #2563eb 0%,
            #2878ed 55%,
            #0891b2 100%
          );
          color: #ffffff;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 0.2px;
          cursor: pointer;
          box-shadow:
            0 9px 22px rgba(37, 99, 235, 0.19),
            0 3px 7px rgba(37, 99, 235, 0.10);
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            filter 0.25s ease;
        }

        .login-button::before {
          content: "";
          position: absolute;
          z-index: -1;
          top: 0;
          left: -110%;
          width: 70%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.25),
            transparent
          );
          transform: skewX(-20deg);
          transition: left 0.65s ease;
        }

        .login-button:hover:not(:disabled) {
          transform: translateY(-3px);
          filter: saturate(1.1);
          box-shadow:
            0 14px 27px rgba(37, 99, 235, 0.25),
            0 4px 10px rgba(37, 99, 235, 0.10);
        }

        .login-button:hover:not(:disabled)::before {
          left: 140%;
        }

        .login-button:active:not(:disabled) {
          transform: translateY(-1px) scale(0.995);
        }

        .login-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          box-shadow: none;
        }

        /* =====================================
           GOOGLE BUTTON
        ===================================== */

        .google-button {
          width: 100%;
          min-height: 51px;
          margin-top: 16px;
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          border: 1px solid #e2e8f0;
          border-radius: 11px;
          background: #ffffff;
          color: #334155;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          box-shadow: 0 2px 7px rgba(15, 23, 42, 0.025);
          transition:
            background 0.22s ease,
            border-color 0.22s ease,
            box-shadow 0.22s ease,
            transform 0.22s ease;
        }

        .google-button svg {
          width: 21px;
          height: 21px;
          flex-shrink: 0;
          display: block;
        }

        .google-button:hover:not(:disabled) {
          background: #f8fbff;
          border-color: #bfdbfe;
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(37, 99, 235, 0.07);
        }

        .google-button:active:not(:disabled) {
          transform: translateY(0);
        }

        .google-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* =====================================
           DIVIDER
        ===================================== */

        .divider {
          display: flex;
          align-items: center;
          gap: 14px;
          margin: 21px 0 0;
          color: #94a3b8;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .divider::before,
        .divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: #e9eef6;
        }

        /* =====================================
           ERROR AND SUCCESS MESSAGES
        ===================================== */

        .error-message,
        .success-message {
          padding: 12px 14px;
          margin-bottom: 17px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
          overflow-wrap: anywhere;
          animation: message-enter 0.25s ease both;
        }

        .error-message {
          color: #b91c1c;
          background: #fff5f5;
          border: 1px solid #fecaca;
        }

        .success-message {
          color: #15803d;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
        }

        /* =====================================
           AUTH VIEW SWITCH
        ===================================== */

        .auth-switch {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 24px;
          color: #64748b;
          font-size: 12px;
          line-height: 1.8;
          text-align: center;
        }

        .auth-switch button {
          padding: 3px 5px;
          border: none;
          background: none;
          color: #2563eb;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .auth-switch button:hover {
          color: #0891b2;
        }

        /* =====================================
           REGISTRATION NOTE
        ===================================== */

        .registration-note {
          display: flex;
          gap: 10px;
          padding: 12px 14px;
          margin-bottom: 20px;
          border: 1px solid #bfdbfe;
          border-radius: 10px;
          background: linear-gradient(
            110deg,
            #eff6ff,
            #f0faff
          );
          color: #1e40af;
          font-size: 11px;
          line-height: 1.6;
        }

        /* =====================================
           FOOTER
        ===================================== */

        .form-footer {
          margin-top: 29px;
          padding-top: 20px;
          border-top: 1px solid #edf1f7;
          color: #94a3b8;
          font-size: 10px;
          line-height: 1.8;
          text-align: center;
        }

        /* =====================================
           ANIMATIONS
        ===================================== */

        @keyframes brand-enter {
          from {
            opacity: 0;
            transform: translateX(-18px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes form-enter {
          from {
            opacity: 0;
            transform: translateX(18px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes content-enter {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes card-enter {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes preview-float {
          0%, 100% {
            transform: translateY(0) rotateX(2deg) rotateY(-3deg);
          }
          50% {
            transform: translateY(-9px) rotateX(2deg) rotateY(-3deg);
          }
        }

        @keyframes chip-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-7px);
          }
        }

        @keyframes orbit-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes chart-grow {
          from {
            transform: scaleY(0.1);
            opacity: 0.3;
          }
          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @keyframes dot-pulse {
          0%, 100% {
            box-shadow: 0 0 0 4px rgba(6, 182, 212, 0.13);
          }
          50% {
            box-shadow: 0 0 0 7px rgba(6, 182, 212, 0.06);
          }
        }

        @keyframes message-enter {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* =====================================
           TABLET RESPONSIVENESS
        ===================================== */

        @media (max-width: 1050px) {
          .brand-panel {
            width: 45%;
            padding: 38px 5%;
          }

          .form-panel {
            width: 55%;
            padding: 40px 5%;
          }

          .brand-content h1 {
            font-size: clamp(34px, 4vw, 45px);
          }

          .lab-art {
            margin-top: 32px;
          }

          .floating-chip-one {
            right: -2px;
          }
        }

        @media (max-width: 800px) {
          .brand-panel {
            width: 42%;
            padding: 32px 4%;
          }

          .form-panel {
            width: 58%;
            padding: 34px 4%;
          }

          .brand-content h1 {
            font-size: 35px;
            letter-spacing: -1.5px;
          }

          .brand-content > p {
            font-size: 13px;
          }

          .preview-window {
            padding: 11px;
          }

          .floating-chip {
            padding: 8px;
            font-size: 9px;
          }

          .floating-chip-icon {
            width: 21px;
            height: 21px;
          }
        }

        /* =====================================
           MOBILE RESPONSIVENESS
        ===================================== */

        @media (max-width: 650px) {
          .login-page {
            min-height: 100vh;
            flex-direction: column;
            background:
              radial-gradient(
                circle at 90% 0%,
                rgba(6, 182, 212, 0.08),
                transparent 35%
              ),
              #f6f9ff;
          }

          .brand-panel {
            display: none;
          }

          .form-panel {
            width: 100%;
            min-height: 100vh;
            min-height: 100dvh;
            padding: 30px 23px;
            background: transparent;
          }

          .login-card {
            max-width: 450px;
            padding: 10px 0;
          }

          .mobile-logo {
            display: block;
            font-size: 27px;
            margin-bottom: 38px;
          }

          .form-heading {
            font-size: 30px;
          }

          .form-subtitle {
            margin-bottom: 25px;
          }

          .form-footer {
            margin-top: 26px;
          }
        }

        @media (max-width: 380px) {
          .form-panel {
            padding: 25px 17px;
          }

          .form-heading {
            font-size: 27px;
          }

          .form-options {
            font-size: 11px;
          }

          .forgot-link {
            font-size: 11px;
          }
        }

        /* =====================================
           ACCESSIBILITY
        ===================================== */

        button:focus-visible,
        input:focus-visible {
          outline: 3px solid rgba(37, 99, 235, 0.2);
          outline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }

      `}</style>

      {/* =====================================
          BRAND PANEL
      ===================================== */}

      <section className="brand-panel">

        <div className="brand-logo">
          CABINORY<span>.</span>
        </div>

        <div className="brand-content">

          <div className="brand-eyebrow">
            <span className="brand-eyebrow-dot" />
            SMART LAB MANAGEMENT
          </div>

          <h1>
            Smarter Labs.
            <span>Better Learning.</span>
          </h1>

          <p>
            Your central platform for managing computer
            laboratories, organizing activities, tracking
            attendance and accessing learning resources.
          </p>

          {/* DECORATIVE DASHBOARD PREVIEW */}

          <div className="lab-art">

            <div className="preview-window">

              <div className="preview-topbar">
                <div className="preview-dots">
                  <span />
                  <span />
                  <span />
                </div>

                <div className="preview-label">
                  CABINORY DASHBOARD
                </div>
              </div>

              <div className="preview-body">

                <div className="preview-sidebar">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>

                <div className="preview-main">

                  <div className="preview-main-heading" />

                  <div className="preview-kpis">
                    <div className="preview-kpi">
                      <span />
                      <strong />
                    </div>

                    <div className="preview-kpi">
                      <span />
                      <strong />
                    </div>

                    <div className="preview-kpi">
                      <span />
                      <strong />
                    </div>
                  </div>

                  <div className="preview-chart">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                </div>
              </div>
            </div>

            <div className="floating-chip floating-chip-one">
              <span className="floating-chip-icon">
                ✓
              </span>
              Smart Management
            </div>

            <div className="floating-chip floating-chip-two">
              <span className="floating-chip-icon">
                ✦
              </span>
              Connected Learning
            </div>

          </div>
        </div>

        <div className="brand-footer">
          Computer Lab Management System
          <span style={{ margin: "0 8px", color: "#cbd5e1" }}>
            |
          </span>
          © 2026 CABINORY
        </div>

      </section>

      {/* =====================================
          FORM PANEL
      ===================================== */}

      <section className="form-panel">

        <div className="login-card">

          <div className="mobile-logo">
            CABINORY<span>.</span>
          </div>

          {/* =================================
              FORGOT PASSWORD
          ================================= */}

          {showForgotPassword ? (
            <>
              <div className="form-eyebrow">
                ACCOUNT RECOVERY
              </div>

              <h2 className="form-heading">
                Forgot Password?
              </h2>

              <p className="form-subtitle">
                Enter your registered email address.
                We'll send you a password reset link
                to recover your account.
              </p>

              <form onSubmit={handleForgotPassword}>

                <label className="field-label">
                  Email Address
                </label>

                <input
                  className="input-field"
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  autoComplete="email"
                  required
                />

                {error && (
                  <div className="error-message">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="success-message">
                    {notice}
                  </div>
                )}

                <button
                  className="login-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Sending..."
                    : "Send Reset Link →"}
                </button>

                <button
                  type="button"
                  className="forgot-link"
                  style={{
                    marginTop: "23px",
                    width: "100%",
                    textAlign: "center",
                  }}
                  onClick={() => {
                    setShowForgotPassword(false);
                    setError("");
                    setNotice("");
                  }}
                >
                  ← Back to Login
                </button>

              </form>
            </>

          ) : authView === "register" ? (

            /* =================================
               ADMIN REGISTRATION
            ================================= */

            <>
              <div className="form-eyebrow">
                ADMINISTRATION
              </div>

              <h2 className="form-heading">
                Create Admin Account
              </h2>

              <p className="form-subtitle">
                Register to access the CABINORY
                administration dashboard.
              </p>

              <div className="registration-note">
                ✦ New registrations receive administrator
                privileges immediately.
              </div>

              <form onSubmit={handleRegister}>

                <label className="field-label">
                  Full Name
                </label>

                <input
                  className="input-field"
                  type="text"
                  placeholder="Enter your full name"
                  value={registerName}
                  onChange={(e) =>
                    setRegisterName(e.target.value)
                  }
                  autoComplete="name"
                  required
                />

                <label className="field-label">
                  Email Address
                </label>

                <input
                  className="input-field"
                  type="email"
                  placeholder="Enter your email"
                  value={registerEmail}
                  onChange={(e) =>
                    setRegisterEmail(e.target.value)
                  }
                  autoComplete="email"
                  required
                />

                <label className="field-label">
                  Password
                </label>

                <div className="password-wrap">

                  <input
                    className="input-field"
                    type={
                      showRegisterPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Create password (minimum 8 characters)"
                    value={registerPassword}
                    onChange={(e) =>
                      setRegisterPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    className="show-password"
                    type="button"
                    onClick={() =>
                      setShowRegisterPassword(
                        !showRegisterPassword
                      )
                    }
                  >
                    {showRegisterPassword
                      ? "Hide"
                      : "Show"}
                  </button>

                </div>

                <label className="field-label">
                  Confirm Password
                </label>

                <div className="password-wrap">

                  <input
                    className="input-field"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    required
                  />

                  <button
                    className="show-password"
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                  >
                    {showConfirmPassword
                      ? "Hide"
                      : "Show"}
                  </button>

                </div>

                {error && (
                  <div className="error-message">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="success-message">
                    {notice}
                  </div>
                )}

                <button
                  className="login-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Creating Account..."
                    : "Create Admin Account →"}
                </button>

              </form>

              <div className="divider">
                OR
              </div>

              <button
                type="button"
                className="google-button"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <GoogleLogo />
                Sign up with Google
              </button>

              <div className="auth-switch">
                Already have an account?

                <button
                  type="button"
                  onClick={() =>
                    switchAuthView("login")
                  }
                >
                  Sign In
                </button>
              </div>

            </>

          ) : (

            /* =================================
               NORMAL LOGIN
            ================================= */

            <>
              <div className="form-eyebrow">
                YOUR LAB. YOUR WORKSPACE.
              </div>

              <h2 className="form-heading">
                Welcome Back!
              </h2>

              <p className="form-subtitle">
                Sign in to access your CABINORY account
                and continue your work.
              </p>

              <div className="role-labels">
                <div className="role-label">
                  <span>✦</span>
                  Student & Admin Access
                </div>
              </div>

              <form onSubmit={handleLogin}>

                <label className="field-label">
                  Email Address
                </label>

                <input
                  className="input-field"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  autoComplete="username"
                  required
                />

                <label className="field-label">
                  Password
                </label>

                <div className="password-wrap">

                  <input
                    className="input-field"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    required
                  />

                  <button
                    className="show-password"
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword
                      ? "Hide"
                      : "Show"}
                  </button>

                </div>

                <div className="form-options">

                  <label className="remember-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) =>
                        setRememberMe(e.target.checked)
                      }
                    />

                    Remember me
                  </label>

                  <button
                    className="forgot-link"
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(true);
                      setError("");
                      setNotice("");
                    }}
                  >
                    Forgot password?
                  </button>

                </div>

                {error && (
                  <div className="error-message">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="success-message">
                    {notice}
                  </div>
                )}

                <button
                  className="login-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Signing in..."
                    : "Sign In →"}
                </button>

              </form>

              <div className="divider">
                OR
              </div>

              <button
                type="button"
                className="google-button"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <GoogleLogo />
                Continue with Google
              </button>

              <div className="auth-switch">
                New administrator?

                <button
                  type="button"
                  onClick={() =>
                    switchAuthView("register")
                  }
                >
                  Create Admin Account
                </button>
              </div>

            </>
          )}

          <div className="form-footer">
            Student accounts are provided by the administrator.
            <br />
            © 2026 CABINORY. All rights reserved.
          </div>

        </div>
      </section>
    </div>
  );
}

export default App;
