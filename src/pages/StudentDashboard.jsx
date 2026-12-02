
import { useState } from "react";

import MyAssignments from "./MyAssignments";
import StudentAnnouncements from "./StudentAnnouncements";
import MyLabTests from "./MyLabTest";
import MyAttendance from "./MyAttendance";
import MyProjects from "./MyProjects";
import StudentBookings from "./StudentBookings";

// ==========================================
// CABINORY STUDENT NAVIGATION
// ==========================================

const menuItems = [
  { name: "Overview", icon: "🏠" },
  { name: "My Attendance", icon: "📊" },
  { name: "My Lab Tests", icon: "🧪" },
  { name: "My Assignments", icon: "📝" },
  { name: "My Projects", icon: "🚀" },
  { name: "Announcements", icon: "📢" },
  { name: "My Bookings", icon: "📅" },
  { name: "My Profile", icon: "👤" },
];

// ==========================================
// STUDENT DASHBOARD
// ==========================================

export default function StudentDashboard({ uid, email, onLogout }) {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ==========================================
  // NAVIGATION
  // ==========================================

  function handleNavigation(page) {
    setActivePage(page);
    setMobileMenuOpen(false);
  }

  // ==========================================
  // OVERVIEW PAGE
  // ==========================================

  function renderOverview() {
    const overviewItems = [
      {
        title: "My Bookings",
        description:
          "Request laboratory time slots and track your computer allocations.",
        icon: "📅",
        color: "cyan",
        page: "My Bookings",
        button: "Manage Bookings",
      },
      {
        title: "My Attendance",
        description:
          "Track your laboratory attendance and attendance percentage.",
        icon: "📊",
        color: "cyan",
        page: "My Attendance",
        button: "View Attendance",
      },
      {
        title: "My Lab Tests",
        description:
          "View and attempt your assigned laboratory tests.",
        icon: "🧪",
        color: "purple",
        page: "My Lab Tests",
        button: "View Lab Tests",
      },
      {
        title: "My Assignments",
        description:
          "Access and submit your academic assignments.",
        icon: "📝",
        color: "orange",
        page: "My Assignments",
        button: "View Assignments",
      },
      {
        title: "My Projects",
        description:
          "Create, organize, and track your academic and personal projects.",
        icon: "🚀",
        color: "purple",
        page: "My Projects",
        button: "Manage Projects",
      },
      {
        title: "Announcements",
        description:
          "Stay informed about important laboratory notices.",
        icon: "📢",
        color: "pink",
        page: "Announcements",
        button: "View Announcements",
      },
      {
        title: "My Profile",
        description:
          "View your CABINORY student account information.",
        icon: "👤",
        color: "green",
        page: "My Profile",
        button: "View Profile",
      },
    ];

    return (
      <div className="sd-overview">

        {/* WELCOME HERO */}

        <section className="sd-hero sd-animate">

          <div className="sd-hero-content">

            <div className="sd-hero-tag">
              <span className="sd-live-dot" />
              STUDENT LEARNING PORTAL
            </div>

            <h1>
              Welcome to
              <br />
              <span>CABINORY.</span>
            </h1>

            <p>
              Your personal learning space for laboratory
              activities, academic assignments, lab tests
              and important announcements.
            </p>

            <button
              className="sd-hero-button"
              type="button"
              onClick={() => handleNavigation("My Assignments")}
            >
              Explore My Workspace
              <span>→</span>
            </button>

          </div>

          {/* ANIMATED DECORATION */}

          <div className="sd-hero-visual" aria-hidden="true">

            <div className="sd-orbit sd-orbit-one" />
            <div className="sd-orbit sd-orbit-two" />
            <div className="sd-orbit sd-orbit-three" />

            <div className="sd-core">
              <span>✦</span>
              <small>LEARN</small>
            </div>

            <div className="sd-floating-node sd-node-one">
              01
            </div>

            <div className="sd-floating-node sd-node-two">
              02
            </div>

            <div className="sd-floating-node sd-node-three">
              03
            </div>

          </div>

          <div className="sd-hero-decoration" />

        </section>

        {/* QUICK ACCESS HEADING */}

        <div className="sd-section-heading sd-animate sd-delay-one">

          <div>
            <span className="sd-eyebrow">
              YOUR WORKSPACE
            </span>

            <h2>Quick Access</h2>

            <p>
              Everything you need in one place
            </p>
          </div>

          <div className="sd-overview-badge">
            <span className="sd-live-dot" />
            STUDENT PORTAL
          </div>

        </div>

        {/* QUICK ACCESS CARDS */}

        <section className="sd-overview-grid">

          {overviewItems.map((item, index) => (
            <div
              className={`sd-overview-card sd-card-${item.color} sd-animate`}
              style={{
                animationDelay: `${0.1 * (index + 1)}s`,
              }}
              key={item.title}
            >

              <div className="sd-card-top">

                <div className="sd-card-icon">
                  {item.icon}
                </div>

                <span className="sd-card-arrow">
                  ↗
                </span>

              </div>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <button
                className="sd-action-button"
                type="button"
                onClick={() => handleNavigation(item.page)}
              >
                {item.button}
                <span>→</span>
              </button>

              <div className="sd-card-line" />

            </div>
          ))}

        </section>

        {/* STUDENT INFORMATION */}

        <section className="sd-bottom-grid">

          <div className="sd-panel sd-activity-panel sd-animate sd-delay-two">

            <div className="sd-panel-heading">
              <div>
                <span className="sd-eyebrow">
                  GETTING STARTED
                </span>

                <h3>Your Learning Workspace</h3>
              </div>

              <div className="sd-status-pill">
                <span className="sd-live-dot" />
                READY
              </div>
            </div>

            <div className="sd-info-content">

              <div className="sd-info-icon">
                ✨
              </div>

              <div>
                <h4>Make the most of CABINORY</h4>

                <p>
                  Explore laboratories, complete assignments,
                  attempt lab tests and stay updated with
                  announcements from your institution.
                </p>
              </div>

            </div>

            <div className="sd-info-footer">
              <span className="sd-live-dot" />
              Your student workspace is ready
            </div>

          </div>

          <div className="sd-panel sd-student-panel sd-animate sd-delay-three">

            <span className="sd-eyebrow">
              STUDENT ACCOUNT
            </span>

            <div className="sd-student-avatar">
              🎓
            </div>

            <h3>Student</h3>

            <p>{email}</p>

            <div className="sd-student-role">
              ✦ CABINORY STUDENT
            </div>

          </div>

        </section>

      </div>
    );
  }

  // ==========================================
  // MODULE ROUTING
  // ==========================================

  function renderPage() {
    switch (activePage) {

      case "My Bookings":
        return <StudentBookings uid={uid} email={email} />;

      case "Overview":
        return renderOverview();

      case "My Attendance":
        return <MyAttendance uid={uid} />;

      case "My Lab Tests":
        return <MyLabTests uid={uid} />;

      case "My Assignments":
        return (
          <MyAssignments
            uid={uid}
            email={email}
          />
        );

      case "My Projects":
        return <MyProjects uid={uid} />;

      case "Announcements":
        return (
          <StudentAnnouncements uid={uid} />
        );

      case "My Profile":
        return (
          <section className="sd-panel sd-profile-page">

            <div className="sd-profile-large-avatar">
              🎓
            </div>

            <span className="sd-eyebrow">
              ACCOUNT INFORMATION
            </span>

            <h2>My Profile</h2>

            <div className="sd-profile-info">

              <div className="sd-profile-info-row">
                <span>Account Type</span>
                <strong>Student</strong>
              </div>

              <div className="sd-profile-info-row">
                <span>Email Address</span>
                <strong>{email}</strong>
              </div>

              <div className="sd-profile-info-row">
                <span>Account ID</span>
                <strong>{uid}</strong>
              </div>

            </div>

            <div className="sd-student-role">
              ✦ CABINORY STUDENT ACCOUNT
            </div>

          </section>
        );

      default:
        return (
          <section className="sd-panel sd-placeholder">

            <div className="sd-placeholder-icon">
              🚀
            </div>

            <span className="sd-eyebrow">
              STUDENT WORKSPACE
            </span>

            <h2>{activePage}</h2>

            <p>
              This section is coming soon.
            </p>

          </section>
        );
    }
  }

  // ==========================================
  // MAIN STUDENT DASHBOARD
  // ==========================================

  return (
    <div
      className={`cabinory-student ${
        mobileMenuOpen ? "sd-menu-open" : ""
      }`}
    >

      <style>{`

        /* =====================================
           GLOBAL RESPONSIVE RESET
        ===================================== */

        .cabinory-student,
        .cabinory-student *,
        .cabinory-student *::before,
        .cabinory-student *::after {
          box-sizing: border-box;
        }

        .cabinory-student {
          --sd-bg: #f4f7fc;
          --sd-card: #ffffff;
          --sd-border: #e6edf7;
          --sd-text: #172b4d;
          --sd-muted: #8291a8;
          --sd-blue: #3478f6;
          --sd-cyan: #06b6d4;

          position: relative;
          display: flex;

          width: 100%;
          min-height: 100vh;
          min-height: 100dvh;

          overflow-x: clip;

          background:
            radial-gradient(
              ellipse at 80% 0%,
              rgba(59, 130, 246, 0.08),
              transparent 35%
            ),
            var(--sd-bg);

          color: var(--sd-text);

          font-family: Inter, "Segoe UI", Arial, sans-serif;

          isolation: isolate;
        }

        .cabinory-student button {
          font-family: inherit;
        }

        .cabinory-student button:focus-visible {
          outline: 3px solid rgba(37, 99, 235, 0.25);
          outline-offset: 3px;
        }

        /* =====================================
           SIDEBAR
        ===================================== */

        .sd-sidebar {
          width: 255px;
          min-width: 255px;

          height: 100vh;
          height: 100dvh;

          position: sticky;
          top: 0;
          z-index: 100;

          display: flex;
          flex-direction: column;

          padding: 25px 16px 17px;

          background: rgba(255, 255, 255, 0.96);

          border-right: 1px solid var(--sd-border);

          box-shadow: 8px 0 35px rgba(31, 65, 114, 0.045);

          backdrop-filter: blur(20px);

          transition: transform 0.3s ease;
        }

        /* BRAND */

        .sd-brand {
          display: flex;
          align-items: center;
          gap: 11px;

          padding: 7px 9px 25px;
          margin-bottom: 25px;

          border-bottom: 1px solid var(--sd-border);
        }

        .sd-brand-symbol {
          width: 42px;
          height: 42px;
          flex-shrink: 0;

          display: grid;
          place-items: center;

          border-radius: 13px;

          background: linear-gradient(135deg, #2563eb, #06b6d4);

          color: white;
          font-size: 22px;
          font-weight: 800;

          box-shadow: 0 6px 18px rgba(37, 99, 235, 0.23);

          transition: transform 0.3s ease;
        }

        .sd-brand:hover .sd-brand-symbol {
          transform: rotate(-8deg) scale(1.07);
        }

        .sd-brand-name {
          margin: 0;

          color: #172b4d;

          font-size: 20px;
          font-weight: 850;
          letter-spacing: 1.8px;
        }

        .sd-brand-subtitle {
          display: block;

          margin-top: 4px;

          color: #93a1b5;

          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }

        .sd-menu-heading {
          margin: 0 0 12px 11px;

          color: #9aa8bb;

          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        /* NAVIGATION */

        .sd-navigation {
          display: flex;
          flex-direction: column;
          gap: 5px;

          flex: 1;
          min-height: 0;

          overflow-y: auto;
          overflow-x: hidden;

          padding-right: 3px;
        }

        .sd-navigation::-webkit-scrollbar {
          width: 4px;
        }

        .sd-navigation::-webkit-scrollbar-thumb {
          background: #dce6f3;
          border-radius: 5px;
        }

        .sd-menu-item {
          width: 100%;
          min-height: 45px;
          flex-shrink: 0;

          display: flex;
          align-items: center;
          gap: 12px;

          padding: 10px 12px;

          border: 1px solid transparent;
          border-radius: 11px;

          background: transparent;
          color: #718198;

          text-align: left;
          font-size: 13px;
          font-weight: 600;

          cursor: pointer;

          transition: all 0.23s ease;
        }

        .sd-menu-item:hover {
          color: #2563eb;
          background: #f0f6ff;
          border-color: #e1edff;
          transform: translateX(3px);
        }

        .sd-menu-item.active {
          color: #2563eb;

          border-color: #dceaff;

          background: linear-gradient(
            100deg,
            #eaf2ff,
            #f1fbff
          );

          box-shadow: inset 3px 0 0 #3478f6;
        }

        .sd-menu-icon {
          width: 26px;
          flex-shrink: 0;

          display: grid;
          place-items: center;

          font-size: 17px;

          transition: transform 0.23s ease;
        }

        .sd-menu-item:hover .sd-menu-icon {
          transform: scale(1.12);
        }

        /* SIDEBAR FOOTER */

        .sd-sidebar-bottom {
          flex-shrink: 0;

          padding-top: 17px;
          margin-top: 13px;

          border-top: 1px solid var(--sd-border);
        }

        .sd-account-label {
          margin: 0 0 8px;

          color: #98a6b9;

          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }

        .sd-sidebar-email {
          margin: 0 0 13px;

          color: #53647d;

          font-size: 11px;
          line-height: 1.6;

          overflow-wrap: anywhere;
        }

        .sd-logout {
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;

          padding: 12px;

          border: 1px solid #ffe0e5;
          border-radius: 10px;

          background: #fff5f6;
          color: #e05269;

          font-size: 12px;
          font-weight: 700;

          cursor: pointer;

          transition: all 0.23s ease;
        }

        .sd-logout:hover {
          border-color: #ffbdc8;
          background: #ffeaee;

          transform: translateY(-2px);

          box-shadow: 0 5px 15px rgba(224, 82, 105, 0.09);
        }

        /* =====================================
           MAIN CONTENT
        ===================================== */

        .sd-main {
          flex: 1;
          width: 0;
          min-width: 0;
          min-height: 100vh;

          padding: 28px clamp(18px, 3vw, 40px) 45px;
        }

        /* HEADER */

        .sd-header {
          min-height: 64px;

          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;

          padding-bottom: 20px;
          margin-bottom: 27px;

          border-bottom: 1px solid var(--sd-border);
        }

        .sd-header-left {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
        }

        .sd-page-title {
          margin: 0;

          color: #172b4d;

          font-size: 23px;
          font-weight: 750;
          letter-spacing: -0.5px;

          overflow-wrap: anywhere;
        }

        .sd-welcome {
          margin: 6px 0 0;

          color: var(--sd-muted);

          font-size: 12px;
          line-height: 1.5;
        }

        .sd-header-right {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-shrink: 0;
        }

        .sd-header-status {
          display: flex;
          align-items: center;
          gap: 8px;

          padding: 9px 12px;

          border: 1px solid #d7f5e8;
          border-radius: 30px;

          background: #effcf6;
          color: #159768;

          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.8px;
        }

        .sd-profile {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .sd-avatar {
          width: 39px;
          height: 39px;
          flex-shrink: 0;

          display: grid;
          place-items: center;

          border: 1px solid #cfe0ff;
          border-radius: 12px;

          background: linear-gradient(135deg, #3478f6, #06b6d4);

          color: white;
          font-size: 19px;

          box-shadow: 0 4px 13px rgba(37, 99, 235, 0.17);
        }

        .sd-profile-details {
          min-width: 0;
        }

        .sd-profile-name {
          margin: 0;

          color: #334763;

          font-size: 12px;
          font-weight: 700;
        }

        .sd-profile-email {
          max-width: 190px;

          margin: 4px 0 0;

          color: #8796aa;

          font-size: 10px;

          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* =====================================
           MOBILE MENU CONTROLS
        ===================================== */

        .sd-mobile-menu-button,
        .sd-sidebar-close,
        .sd-sidebar-backdrop {
          display: none;
        }

        /* =====================================
           MODULE CONTENT
        ===================================== */

        .sd-module-content {
          width: 100%;
          min-width: 0;
          max-width: 100%;

          animation: sd-page-enter 0.35s ease both;

          scrollbar-width: thin;
          scrollbar-color: #d3e1f3 transparent;
        }

        .sd-module-content > * {
          max-width: 100%;
          min-width: 0;
        }

        .sd-module-content img,
        .sd-module-content video,
        .sd-module-content canvas,
        .sd-module-content iframe {
          max-width: 100%;
        }

        .sd-module-content input,
        .sd-module-content select,
        .sd-module-content textarea,
        .sd-module-content button {
          max-width: 100%;
        }

        .sd-module-content table {
          max-width: 100%;
          border-collapse: collapse;
        }

        .sd-module-content::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .sd-module-content::-webkit-scrollbar-thumb {
          background: #d3e1f3;
          border-radius: 10px;
        }

        /* =====================================
           OVERVIEW
        ===================================== */

        .sd-overview {
          width: 100%;
          min-width: 0;

          animation: sd-page-enter 0.4s ease both;
        }

        /* HERO */

        .sd-hero {
          position: relative;

          min-height: 300px;

          display: flex;
          align-items: center;
          justify-content: space-between;

          overflow: hidden;

          padding: clamp(24px, 3.2vw, 42px);
          margin-bottom: 35px;

          border: 1px solid #d9e9ff;
          border-radius: 21px;

          background:
            radial-gradient(
              circle at 78% 45%,
              rgba(6, 182, 212, 0.13),
              transparent 31%
            ),
            linear-gradient(
              115deg,
              #ffffff,
              #edf5ff 58%,
              #e7faff
            );

          box-shadow: 0 15px 45px rgba(38, 91, 155, 0.08);
        }

        .sd-hero-content {
          position: relative;
          z-index: 3;

          max-width: 570px;
          min-width: 0;
        }

        .sd-hero-tag {
          display: inline-flex;
          align-items: center;
          gap: 9px;

          padding: 8px 12px;
          margin-bottom: 17px;

          border: 1px solid #ccecff;
          border-radius: 30px;

          background: #f0fbff;
          color: #0785ae;

          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .sd-live-dot {
          width: 7px;
          height: 7px;
          flex-shrink: 0;

          display: inline-block;

          border-radius: 50%;
          background: #24c58a;

          box-shadow: 0 0 9px rgba(36, 197, 138, 0.5);

          animation: sd-pulse 2s infinite;
        }

        .sd-hero h1 {
          margin: 0;

          color: #172b4d;

          font-size: clamp(32px, 4.2vw, 50px);
          font-weight: 850;
          line-height: 1.12;
          letter-spacing: -1.8px;
        }

        .sd-hero h1 span {
          color: #3478f6;
          text-shadow: 0 5px 20px rgba(52, 120, 246, 0.12);
        }

        .sd-hero p {
          max-width: 490px;

          margin: 15px 0 22px;

          color: #718198;

          font-size: 13px;
          line-height: 1.8;
        }

        .sd-hero-button {
          min-height: 44px;

          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 13px;

          padding: 12px 19px;

          border: 1px solid #3478f6;
          border-radius: 10px;

          background: linear-gradient(110deg, #3478f6, #089fc0);
          color: white;

          font-size: 12px;
          font-weight: 750;

          cursor: pointer;

          box-shadow: 0 7px 20px rgba(52, 120, 246, 0.2);

          transition: all 0.25s ease;
        }

        .sd-hero-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 28px rgba(52, 120, 246, 0.3);
        }

        .sd-hero-button span {
          font-size: 18px;
          transition: transform 0.25s ease;
        }

        .sd-hero-button:hover span {
          transform: translateX(4px);
        }

        .sd-hero-decoration {
          position: absolute;

          width: 310px;
          height: 310px;

          top: -165px;
          right: 100px;

          border: 1px solid rgba(52, 120, 246, 0.1);
          border-radius: 50%;

          pointer-events: none;
        }

        /* HERO ANIMATION */

        .sd-hero-visual {
          position: relative;

          width: 280px;
          min-width: 220px;
          height: 250px;

          display: grid;
          place-items: center;

          z-index: 2;
          flex-shrink: 0;
        }

        .sd-orbit {
          position: absolute;

          border: 1px solid rgba(52, 120, 246, 0.24);
          border-radius: 50%;

          animation: sd-orbit-spin 16s linear infinite;
        }

        .sd-orbit-one {
          width: 225px;
          height: 225px;
        }

        .sd-orbit-two {
          width: 170px;
          height: 170px;

          border-color: rgba(6, 182, 212, 0.3);

          animation-direction: reverse;
          animation-duration: 12s;
        }

        .sd-orbit-three {
          width: 275px;
          height: 105px;

          transform: rotate(-35deg);
          border-color: rgba(52, 120, 246, 0.25);
        }

        .sd-core {
          position: relative;

          width: 92px;
          height: 92px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          border: 1px solid rgba(255, 255, 255, 0.8);
          border-radius: 27px;

          background: linear-gradient(145deg, #3478f6, #06b6d4);
          color: white;

          box-shadow:
            0 10px 30px rgba(52, 120, 246, 0.25),
            inset 0 0 22px rgba(255,255,255,0.2);

          animation: sd-core-float 4s ease-in-out infinite;
        }

        .sd-core span {
          font-size: 37px;
          line-height: 39px;
        }

        .sd-core small {
          margin-top: 2px;

          font-size: 8px;
          font-weight: 850;
          letter-spacing: 2px;
        }

        .sd-floating-node {
          position: absolute;

          width: 34px;
          height: 34px;

          display: grid;
          place-items: center;

          border: 1px solid #d5e8ff;
          border-radius: 10px;

          background: white;
          color: #3478f6;

          font-size: 9px;
          font-weight: 800;

          box-shadow: 0 5px 15px rgba(52, 120, 246, 0.12);

          animation: sd-node-float 3.5s ease-in-out infinite;
        }

        .sd-node-one {
          top: 22px;
          right: 43px;
        }

        .sd-node-two {
          bottom: 30px;
          left: 35px;
          animation-delay: 0.8s;
        }

        .sd-node-three {
          top: 100px;
          right: 5px;
          animation-delay: 1.4s;
        }

        /* =====================================
           SECTION HEADING
        ===================================== */

        .sd-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;

          margin-bottom: 19px;
        }

        .sd-eyebrow {
          display: block;

          margin-bottom: 7px;

          color: #3478f6;

          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.7px;
        }

        .sd-section-heading h2 {
          margin: 0;

          color: #172b4d;

          font-size: 21px;
          font-weight: 750;
        }

        .sd-section-heading p {
          margin: 5px 0 0;

          color: var(--sd-muted);
          font-size: 11px;
        }

        .sd-overview-badge {
          display: flex;
          align-items: center;
          gap: 8px;

          padding: 9px 12px;

          border: 1px solid var(--sd-border);
          border-radius: 30px;

          background: white;
          color: #718198;

          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        /* =====================================
           QUICK ACCESS CARDS
        ===================================== */

        .sd-overview-grid {
          display: grid;

          grid-template-columns: repeat(3, minmax(0, 1fr));

          gap: 17px;
        }

        .sd-overview-card {
          position: relative;

          min-width: 0;
          overflow: hidden;

          display: flex;
          flex-direction: column;
          align-items: flex-start;

          padding: 19px;

          border: 1px solid var(--sd-border);
          border-radius: 15px;

          background: white;

          box-shadow: 0 5px 20px rgba(31, 65, 114, 0.045);

          transition: all 0.28s ease;
        }

        .sd-overview-card:hover {
          transform: translateY(-6px);

          border-color: #c9ddff;

          box-shadow: 0 13px 30px rgba(37, 99, 235, 0.1);
        }

        .sd-card-top {
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;

          margin-bottom: 18px;
        }

        .sd-card-icon {
          width: 45px;
          height: 45px;
          flex-shrink: 0;

          display: grid;
          place-items: center;

          border: 1px solid #e0ebff;
          border-radius: 12px;

          background: #eff5ff;

          font-size: 22px;

          transition: transform 0.3s ease;
        }

        .sd-overview-card:hover .sd-card-icon {
          transform: scale(1.1) rotate(-5deg);
        }

        .sd-card-arrow {
          color: #a0aec0;
          font-size: 17px;

          transition: all 0.25s ease;
        }

        .sd-overview-card:hover .sd-card-arrow {
          color: #3478f6;
          transform: translate(3px, -3px);
        }

        .sd-overview-card h3 {
          margin: 0 0 8px;

          color: #334763;

          font-size: 14px;
          font-weight: 750;
        }

        .sd-overview-card > p {
          min-height: 42px;

          margin: 0 0 18px;

          color: #8291a8;

          font-size: 11px;
          line-height: 1.7;
        }

        .sd-action-button {
          min-height: 38px;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;

          margin-top: auto;
          padding: 9px 13px;

          border: 1px solid #dbeafe;
          border-radius: 9px;

          background: #f0f6ff;
          color: #2563eb;

          font-size: 11px;
          font-weight: 750;

          cursor: pointer;

          transition: all 0.23s ease;
        }

        .sd-action-button:hover {
          border-color: #3478f6;

          background: linear-gradient(
            100deg,
            #3478f6,
            #089fc0
          );

          color: white;

          transform: translateY(-2px);

          box-shadow: 0 6px 15px rgba(52, 120, 246, 0.16);
        }

        .sd-action-button span {
          font-size: 15px;
          transition: transform 0.2s ease;
        }

        .sd-action-button:hover span {
          transform: translateX(3px);
        }

        .sd-card-line {
          height: 3px;

          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;

          background: linear-gradient(
            90deg,
            transparent,
            #4285ff,
            #36d9ff,
            transparent
          );

          opacity: 0.55;

          transform: scaleX(0.35);
          transform-origin: left;

          transition: transform 0.3s ease;
        }

        .sd-overview-card:hover .sd-card-line {
          transform: scaleX(1);
        }

        /* CARD COLOR THEMES */

        .sd-card-cyan .sd-card-icon {
          background: #e9fbff;
        }

        .sd-card-purple .sd-card-icon {
          background: #f3efff;
        }

        .sd-card-orange .sd-card-icon {
          background: #fff4e9;
        }

        .sd-card-pink .sd-card-icon {
          background: #fff0f6;
        }

        .sd-card-green .sd-card-icon {
          background: #ecfdf5;
        }

        /* =====================================
           LOWER INFORMATION PANELS
        ===================================== */

        .sd-bottom-grid {
          display: grid;

          grid-template-columns:
            minmax(0, 1.45fr)
            minmax(0, 0.8fr);

          gap: 18px;

          margin-top: 22px;
        }

        .sd-panel {
          min-width: 0;

          padding: 23px;

          border: 1px solid var(--sd-border);
          border-radius: 15px;

          background: white;

          box-shadow: 0 5px 20px rgba(31, 65, 114, 0.045);

          transition: box-shadow 0.25s ease;
        }

        .sd-panel:hover {
          box-shadow: 0 9px 27px rgba(31, 65, 114, 0.075);
        }

        .sd-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;

          margin-bottom: 24px;
        }

        .sd-panel-heading h3,
        .sd-student-panel h3 {
          margin: 0;
          color: #172b4d;
          font-size: 17px;
        }

        .sd-status-pill {
          display: flex;
          align-items: center;
          gap: 8px;

          padding: 8px 11px;

          border: 1px solid #d7f5e8;
          border-radius: 30px;

          background: #effcf6;
          color: #159768;

          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .sd-info-content {
          display: flex;
          align-items: center;
          gap: 15px;

          padding: 17px;

          border: 1px solid #e2efff;
          border-radius: 12px;

          background: #f5f9ff;
        }

        .sd-info-icon {
          width: 45px;
          height: 45px;
          flex-shrink: 0;

          display: grid;
          place-items: center;

          border-radius: 12px;

          background: #e6f5ff;
          color: #089bb5;

          font-size: 23px;
        }

        .sd-info-content h4 {
          margin: 0 0 6px;
          color: #334763;
          font-size: 13px;
        }

        .sd-info-content p {
          margin: 0;

          color: #8291a8;

          font-size: 11px;
          line-height: 1.7;
        }

        .sd-info-footer {
          display: flex;
          align-items: center;
          gap: 9px;

          padding-top: 17px;
          margin-top: 17px;

          border-top: 1px solid var(--sd-border);

          color: #159768;

          font-size: 11px;
          font-weight: 650;
        }

        /* STUDENT IDENTITY */

        .sd-student-panel {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          text-align: center;
        }

        .sd-student-avatar {
          width: 65px;
          height: 65px;

          display: grid;
          place-items: center;

          margin: 10px 0 12px;

          border: 1px solid #d3e5ff;
          border-radius: 20px;

          background: linear-gradient(135deg, #3478f6, #089fc0);

          font-size: 28px;

          box-shadow: 0 6px 20px rgba(52, 120, 246, 0.2);

          transition: transform 0.3s ease;
        }

        .sd-student-panel:hover .sd-student-avatar {
          transform: translateY(-4px) rotate(4deg);
        }

        .sd-student-panel > p {
          max-width: 100%;

          margin: 9px 0 15px;

          color: #8796aa;

          font-size: 11px;
          line-height: 1.6;

          overflow-wrap: anywhere;
        }

        .sd-student-role {
          max-width: 100%;

          padding: 8px 12px;

          border: 1px solid #dceaff;
          border-radius: 30px;

          background: #f0f6ff;
          color: #3478f6;

          font-size: 9px;
          font-weight: 850;
          letter-spacing: 0.8px;
        }

        /* =====================================
           PLACEHOLDER PAGES
        ===================================== */

        .sd-placeholder {
          min-height: 300px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          padding: 35px 20px;

          text-align: center;

          animation: sd-page-enter 0.4s ease both;
        }

        .sd-placeholder-icon {
          width: 72px;
          height: 72px;

          display: grid;
          place-items: center;

          margin-bottom: 18px;

          border: 1px solid #dceaff;
          border-radius: 22px;

          background: linear-gradient(
            135deg,
            #eff6ff,
            #ecfeff
          );

          font-size: 32px;

          box-shadow: 0 8px 20px rgba(52, 120, 246, 0.08);
        }

        .sd-placeholder h2 {
          margin: 5px 0 9px;

          color: #172b4d;
          font-size: 22px;
        }

        .sd-placeholder p {
          max-width: 100%;

          color: var(--sd-muted);

          font-size: 13px;
          line-height: 1.7;
        }

        /* =====================================
           PROFILE PAGE
        ===================================== */

        .sd-profile-page {
          max-width: 650px;
          margin: 0 auto;

          display: flex;
          flex-direction: column;
          align-items: center;

          text-align: center;
        }

        .sd-profile-large-avatar {
          width: 75px;
          height: 75px;

          display: grid;
          place-items: center;

          margin: 8px 0 15px;

          border-radius: 22px;

          background: linear-gradient(135deg, #3478f6, #089fc0);

          font-size: 34px;

          box-shadow: 0 7px 22px rgba(52, 120, 246, 0.2);
        }

        .sd-profile-page h2 {
          margin: 0 0 22px;

          color: #172b4d;
          font-size: 22px;
        }

        .sd-profile-info {
          width: 100%;

          padding: 5px 17px;

          margin-bottom: 22px;

          border: 1px solid #e5edf8;
          border-radius: 13px;

          background: #f8fbff;

          text-align: left;
        }

        .sd-profile-info-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;

          padding: 15px 0;

          border-bottom: 1px solid #e8eef6;

          font-size: 12px;
          line-height: 1.6;
        }

        .sd-profile-info-row:last-child {
          border-bottom: none;
        }

        .sd-profile-info-row span {
          flex-shrink: 0;
          color: #8291a8;
        }

        .sd-profile-info-row strong {
          max-width: 70%;

          color: #334763;

          text-align: right;
          overflow-wrap: anywhere;
          font-weight: 650;
        }

        /* =====================================
           ANIMATIONS
        ===================================== */

        .sd-animate {
          animation: sd-fade-up 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }

        .sd-delay-one {
          animation-delay: 0.12s;
        }

        .sd-delay-two {
          animation-delay: 0.22s;
        }

        .sd-delay-three {
          animation-delay: 0.32s;
        }

        @keyframes sd-fade-up {
          from {
            opacity: 0;
            transform: translateY(19px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes sd-page-enter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes sd-pulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 9px rgba(36, 197, 138, 0.5);
          }

          50% {
            opacity: 0.55;
            box-shadow: 0 0 3px rgba(36, 197, 138, 0.2);
          }
        }

        @keyframes sd-orbit-spin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @keyframes sd-core-float {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-8px);
          }
        }

        @keyframes sd-node-float {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-7px);
          }
        }

        /* =====================================
           SMALL DESKTOP / LAPTOP
        ===================================== */

        @media (max-width: 1250px) {
          .sd-sidebar {
            width: 235px;
            min-width: 235px;
          }

          .sd-main {
            padding-left: 24px;
            padding-right: 24px;
          }

          .sd-overview-grid {
            gap: 13px;
          }

          .sd-overview-card {
            padding: 15px;
          }

          .sd-hero-visual {
            transform: scale(0.88);
            transform-origin: center right;
          }
        }

        /* =====================================
           TABLETS AND COMPACT LAPTOPS
        ===================================== */

        @media (max-width: 1000px) {
          .cabinory-student {
            display: block;
          }

          .sd-sidebar {
            position: fixed;
            top: 0;
            bottom: 0;
            left: 0;

            width: min(285px, 86vw);
            min-width: 0;

            height: 100vh;
            height: 100dvh;

            transform: translateX(-105%);
            transition: transform 0.3s ease;

            z-index: 101;
          }

          .sd-menu-open .sd-sidebar {
            transform: translateX(0);
          }

          .sd-sidebar-close {
            width: 32px;
            height: 32px;
            flex-shrink: 0;

            display: grid;
            place-items: center;

            margin-left: auto;

            border: 1px solid var(--sd-border);
            border-radius: 8px;

            background: transparent;
            color: #52647d;

            font-size: 19px;

            cursor: pointer;
          }

          .sd-sidebar-backdrop {
            position: fixed;
            inset: 0;
            z-index: 100;

            display: block;

            padding: 0;
            border: none;

            background: rgba(22, 39, 65, 0.38);

            opacity: 0;
            visibility: hidden;
            pointer-events: none;

            transition:
              opacity 0.3s ease,
              visibility 0.3s ease;
          }

          .sd-menu-open .sd-sidebar-backdrop {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
          }

          .sd-main {
            width: 100%;
            min-height: 100vh;

            padding: 25px 27px 40px;
          }

          .sd-mobile-menu-button {
            width: 41px;
            height: 41px;
            flex-shrink: 0;

            display: grid;
            place-items: center;

            border: 1px solid #dceaff;
            border-radius: 10px;

            background: #eff6ff;
            color: #3478f6;

            font-size: 20px;

            cursor: pointer;

            transition: all 0.2s ease;
          }

          .sd-mobile-menu-button:hover {
            background: #e0edff;
            transform: scale(1.04);
          }

          .sd-hero {
            min-height: 285px;
          }

          .sd-hero-visual {
            transform: scale(0.82);
            transform-origin: center right;
          }
        }

        /* =====================================
           TABLET PORTRAIT
        ===================================== */

        @media (max-width: 760px) {
          .sd-main {
            padding: 21px 19px 35px;
          }

          .sd-header {
            margin-bottom: 22px;
            padding-bottom: 17px;
          }

          .sd-header-status {
            display: none;
          }

          .sd-hero {
            min-height: 270px;
            padding: 26px;
          }

          .sd-hero-content {
            max-width: 100%;
          }

          .sd-hero h1 {
            font-size: 39px;
          }

          .sd-hero-visual {
            position: absolute;

            right: -50px;
            bottom: -40px;

            opacity: 0.33;

            transform: scale(0.85);

            pointer-events: none;
          }

          .sd-overview-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 13px;
          }

          .sd-bottom-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .sd-student-panel {
            min-height: 230px;
          }
        }

        /* =====================================
           MOBILE PHONES
        ===================================== */

        @media (max-width: 520px) {
          .sd-main {
            padding: 17px 13px 28px;
          }

          .sd-header {
            gap: 8px;
            align-items: center;
          }

          .sd-header-left {
            gap: 9px;
          }

          .sd-mobile-menu-button {
            width: 37px;
            height: 37px;
            font-size: 18px;
          }

          .sd-page-title {
            font-size: 19px;
          }

          .sd-welcome {
            max-width: 210px;
            font-size: 10px;
            line-height: 1.5;
          }

          .sd-header-right {
            gap: 8px;
          }

          .sd-profile-details {
            display: none;
          }

          .sd-avatar {
            width: 35px;
            height: 35px;
            border-radius: 11px;
          }

          .sd-hero {
            min-height: 265px;

            padding: 22px 18px;
            margin-bottom: 27px;

            border-radius: 16px;
          }

          .sd-hero-tag {
            padding: 7px 10px;
            font-size: 8px;
          }

          .sd-hero h1 {
            font-size: clamp(31px, 9vw, 36px);
            letter-spacing: -1.2px;
          }

          .sd-hero p {
            max-width: 330px;

            font-size: 11px;
            line-height: 1.7;
          }

          .sd-hero-button {
            min-height: 42px;

            padding: 10px 14px;

            font-size: 11px;
          }

          .sd-hero-visual {
            right: -105px;
            opacity: 0.22;
          }

          .sd-section-heading {
            align-items: flex-start;
            margin-bottom: 15px;
          }

          .sd-section-heading h2 {
            font-size: 18px;
          }

          .sd-section-heading p {
            font-size: 10px;
          }

          .sd-overview-badge {
            display: none;
          }

          .sd-overview-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .sd-overview-card {
            padding: 13px;
            border-radius: 13px;
          }

          .sd-card-top {
            margin-bottom: 14px;
          }

          .sd-card-icon {
            width: 37px;
            height: 37px;
            border-radius: 10px;
            font-size: 19px;
          }

          .sd-overview-card h3 {
            font-size: 12px;
          }

          .sd-overview-card > p {
            min-height: 55px;
            font-size: 10px;
          }

          .sd-action-button {
            min-height: 35px;
            width: 100%;

            padding: 8px 7px;

            font-size: 9px;
            gap: 5px;
          }

          .sd-bottom-grid {
            margin-top: 16px;
          }

          .sd-panel {
            padding: 16px;
            border-radius: 13px;
          }

          .sd-panel-heading {
            margin-bottom: 18px;
          }

          .sd-panel-heading h3 {
            font-size: 15px;
          }

          .sd-info-content {
            padding: 13px;
            gap: 11px;
          }

          .sd-info-content h4 {
            font-size: 12px;
          }

          .sd-info-content p {
            font-size: 10px;
          }

          .sd-info-footer {
            font-size: 10px;
          }

          .sd-placeholder {
            min-height: 260px;
          }
        }

        /* =====================================
           EXTRA SMALL PHONES
        ===================================== */

        @media (max-width: 360px) {
          .sd-main {
            padding-left: 10px;
            padding-right: 10px;
          }

          .sd-page-title {
            font-size: 17px;
          }

          .sd-welcome {
            max-width: 170px;
            font-size: 9px;
          }

          .sd-hero {
            padding: 19px 15px;
          }

          .sd-hero h1 {
            font-size: 29px;
          }

          .sd-overview-grid {
            grid-template-columns: 1fr;
          }

          .sd-overview-card {
            padding: 15px;
          }

          .sd-overview-card > p {
            min-height: 0;
          }

          .sd-action-button {
            width: fit-content;
            min-width: 125px;
            font-size: 10px;
          }

          .sd-panel {
            padding: 13px;
          }

          .sd-profile-info-row {
            font-size: 11px;
          }
        }

        /* =====================================
           LANDSCAPE / SHORT SCREENS
        ===================================== */

        @media (max-height: 550px) and (min-width: 1001px) {
          .sd-sidebar {
            overflow-y: auto;
          }

          .sd-navigation {
            flex: 0 1 auto;
            min-height: 100px;
          }
        }

        /* =====================================
           REDUCED MOTION
        ===================================== */

        @media (prefers-reduced-motion: reduce) {
          .cabinory-student *,
          .cabinory-student *::before,
          .cabinory-student *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }

      `}</style>

      {/* =====================================
          SIDEBAR BACKDROP
      ===================================== */}

      <button
        className="sd-sidebar-backdrop"
        type="button"
        aria-label="Close navigation menu"
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* =====================================
          SIDEBAR
      ===================================== */}

      <aside className="sd-sidebar">

        <div className="sd-brand">

          <div className="sd-brand-symbol">
            C
          </div>

          <div>
            <h2 className="sd-brand-name">
              CABINORY
            </h2>

            <span className="sd-brand-subtitle">
              STUDENT PORTAL
            </span>
          </div>

          <button
            className="sd-sidebar-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            ×
          </button>

        </div>

        <p className="sd-menu-heading">
          STUDENT NAVIGATION
        </p>

        <nav className="sd-navigation">

          {menuItems.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => handleNavigation(item.name)}
              className={`sd-menu-item ${
                activePage === item.name ? "active" : ""
              }`}
              aria-current={
                activePage === item.name ? "page" : undefined
              }
            >
              <span className="sd-menu-icon">
                {item.icon}
              </span>

              <span>{item.name}</span>
            </button>
          ))}

        </nav>

        <div className="sd-sidebar-bottom">

          <p className="sd-account-label">
            SIGNED IN AS STUDENT
          </p>

          <p className="sd-sidebar-email">
            {email}
          </p>

          <button
            className="sd-logout"
            type="button"
            onClick={onLogout}
          >
            <span>↪</span>
            Logout
          </button>

        </div>

      </aside>

      {/* =====================================
          MAIN CONTENT
      ===================================== */}

      <main className="sd-main">

        <header className="sd-header">

          <div className="sd-header-left">

            <button
              className="sd-mobile-menu-button"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              ☰
            </button>

            <div>
              <h2 className="sd-page-title">
                {activePage}
              </h2>

              <p className="sd-welcome">
                Welcome to your CABINORY student portal
              </p>
            </div>

          </div>

          <div className="sd-header-right">

            <div className="sd-header-status">
              <span className="sd-live-dot" />
              STUDENT PORTAL
            </div>

            <div className="sd-profile">

              <div className="sd-avatar">
                🎓
              </div>

              <div className="sd-profile-details">
                <p className="sd-profile-name">
                  Student
                </p>

                <p className="sd-profile-email">
                  {email}
                </p>
              </div>

            </div>

          </div>

        </header>

        {/* SELECTED STUDENT MODULE */}

        <div
          key={activePage}
          className="sd-module-content"
        >
          {renderPage()}
        </div>

      </main>

    </div>
  );
}
