
import { useState } from "react";

import Students from "./Students";
import Laboratories from "./Laboratories";
import Attendance from "./Attendance";
import LabAssignments from "./LabAssignments";
import Computers from "./Computers";
import LabManuals from "./LabManuals";
import Announcements from "./Announcements";
import LabTests from "./LabTests";
import Bookings from "./Bookings";

// ==========================================
// CABINORY NAVIGATION
// ==========================================

const menuItems = [
  { name: "Overview", icon: "▦" },
  { name: "Students", icon: "👥" },
  { name: "Laboratories", icon: "🏢" },
  { name: "Attendance", icon: "📋" },
  { name: "Lab Assignments", icon: "📝" },
  { name: "Lab Tests", icon: "🧪" },
  { name: "Computers", icon: "🖥️" },
  { name: "Lab Manuals", icon: "📚" },
  { name: "Bookings", icon: "📅" },
  { name: "Announcements", icon: "📢" },
];

const stats = [
  {
    title: "Total Students",
    value: "0",
    icon: "👥",
    color: "blue",
    description: "Registered students",
  },
  {
    title: "Total Laboratories",
    value: "0",
    icon: "🏢",
    color: "cyan",
    description: "Available labs",
  },
  {
    title: "Total Computers",
    value: "0",
    icon: "🖥️",
    color: "purple",
    description: "Registered computers",
  },
  {
    title: "Pending Bookings",
    value: "0",
    icon: "📅",
    color: "orange",
    description: "Awaiting approval",
  },
];

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export default function AdminDashboard({ email, onLogout }) {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavigation(page) {
    setActivePage(page);
    setMobileMenuOpen(false);
  }

  // ==========================================
  // MODULE ROUTING
  // ==========================================

  function renderPage() {
    switch (activePage) {
      case "Students":
        return <Students />;

      case "Laboratories":
        return <Laboratories />;

      case "Attendance":
        return <Attendance />;

      case "Lab Assignments":
        return <LabAssignments />;

      case "Lab Tests":
        return <LabTests />;

      case "Computers":
        return <Computers />;

      case "Bookings":
        return <Bookings />;  

      case "Lab Manuals":
        return <LabManuals />;

      case "Announcements":
        return <Announcements />;

      case "Overview":
        return renderOverview();

      default:
        return (
          <section className="ca-panel ca-coming-soon">
            <div className="ca-coming-icon">🚀</div>
            <span className="ca-eyebrow">WORKSPACE MODULE</span>
            <h2>{activePage}</h2>
            <p>This management module is coming next.</p>
          </section>
        );
    }
  }

  // ==========================================
  // OVERVIEW PAGE
  // ==========================================

  function renderOverview() {
    return (
      <div className="ca-overview" key="overview">

        <section className="ca-hero ca-animate">
          <div className="ca-hero-content">
            <div className="ca-hero-tag">
              <span className="ca-live-dot" />
              ADMIN CONTROL CENTER
            </div>

            <h1>
              Welcome to
              <br />
              <span>CABINORY.</span>
            </h1>

            <p>
              Your intelligent command center for managing
              computer laboratories, students, academic
              activities and digital resources.
            </p>

            <button
              className="ca-hero-button"
              onClick={() => handleNavigation("Laboratories")}
            >
              Explore Laboratories
              <span>→</span>
            </button>
          </div>

          <div className="ca-hero-visual" aria-hidden="true">
            <div className="ca-orbit ca-orbit-one" />
            <div className="ca-orbit ca-orbit-two" />
            <div className="ca-orbit ca-orbit-three" />

            <div className="ca-core">
              <span>⌘</span>
              <small>CB</small>
            </div>

            <div className="ca-floating-node ca-node-one">01</div>
            <div className="ca-floating-node ca-node-two">02</div>
            <div className="ca-floating-node ca-node-three">03</div>
          </div>

          <div className="ca-hero-decoration" />
        </section>

        <div className="ca-section-heading ca-animate ca-delay-one">
          <div>
            <span className="ca-eyebrow">ANALYTICS</span>
            <h2>Dashboard Overview</h2>
            <p>Your system at a glance</p>
          </div>

          <div className="ca-overview-badge">
            <span className="ca-live-dot" />
            SYSTEM OVERVIEW
          </div>
        </div>

        <section className="ca-stats-grid">
          {stats.map((stat, index) => (
            <div
              className={`ca-stat-card ca-stat-${stat.color} ca-animate`}
              style={{ animationDelay: `${0.12 * (index + 1)}s` }}
              key={stat.title}
            >
              <div className="ca-stat-top">
                <div className="ca-stat-icon">{stat.icon}</div>
                <span className="ca-stat-indicator">LIVE</span>
              </div>

              <div className="ca-stat-value">{stat.value}</div>

              <h3>{stat.title}</h3>
              <p>{stat.description}</p>
              <div className="ca-stat-line" />
            </div>
          ))}
        </section>

        <section className="ca-bottom-grid">

          <div className="ca-panel ca-system-panel ca-animate ca-delay-two">
            <div className="ca-panel-heading">
              <div>
                <span className="ca-eyebrow">MONITORING</span>
                <h3>System Status</h3>
              </div>

              <div className="ca-status-pill">
                <span className="ca-live-dot" />
                ONLINE
              </div>
            </div>

            <div className="ca-system-content">
              <div className="ca-system-icon">⚡</div>

              <div>
                <h4>All systems ready</h4>
                <p>
                  CABINORY administration dashboard is ready.
                </p>
              </div>
            </div>

            <div className="ca-system-footer">
              <span className="ca-live-dot" />
              Admin authenticated successfully
            </div>
          </div>

          <div className="ca-panel ca-identity-panel ca-animate ca-delay-three">
            <span className="ca-eyebrow">ACCOUNT INFORMATION</span>

            <div className="ca-identity-avatar">A</div>

            <h3>Administrator</h3>
            <p>{email}</p>

            <div className="ca-identity-role">
              ✦ SYSTEM ADMINISTRATOR
            </div>
          </div>

        </section>
      </div>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div className={`cabinory-admin ${mobileMenuOpen ? "ca-menu-open" : ""}`}>

      <style>{`

        /* =====================================
           LIGHT FUTURISTIC DESIGN SYSTEM
        ===================================== */

        .cabinory-admin {
          --ca-bg: #f4f7fc;
          --ca-sidebar: #ffffff;
          --ca-card: #ffffff;
          --ca-card-hover: #fafdff;
          --ca-border: #e6edf7;
          --ca-text: #172b4d;
          --ca-muted: #8291a8;
          --ca-blue: #3478f6;
          --ca-cyan: #06b6d4;
          --ca-purple: #8b5cf6;

          position: relative;
          display: flex;
          width: 100%;
          min-height: 100vh;
          overflow: hidden;
          background:
            radial-gradient(
              ellipse at 80% 0%,
              rgba(59, 130, 246, 0.08),
              transparent 35%
            ),
            var(--ca-bg);
          color: var(--ca-text);
          font-family: Inter, "Segoe UI", Arial, sans-serif;
          isolation: isolate;
        }

        .cabinory-admin *,
        .cabinory-admin *::before,
        .cabinory-admin *::after {
          box-sizing: border-box;
        }

        .cabinory-admin button {
          font-family: inherit;
        }

        /* SIDEBAR */

        .ca-sidebar {
          width: 265px;
          min-width: 265px;
          height: 100vh;
          position: sticky;
          top: 0;
          z-index: 20;
          display: flex;
          flex-direction: column;
          padding: 28px 17px 18px;
          background: rgba(255, 255, 255, 0.94);
          border-right: 1px solid var(--ca-border);
          box-shadow: 8px 0 35px rgba(31, 65, 114, 0.045);
          backdrop-filter: blur(20px);
        }

        .ca-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 7px 10px 29px;
          border-bottom: 1px solid var(--ca-border);
          margin-bottom: 28px;
        }

        .ca-brand-symbol {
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

        .ca-brand:hover .ca-brand-symbol {
          transform: rotate(-8deg) scale(1.07);
        }

        .ca-brand-name {
          margin: 0;
          color: #172b4d;
          font-size: 20px;
          font-weight: 850;
          letter-spacing: 1.8px;
        }

        .ca-brand-subtitle {
          display: block;
          margin-top: 4px;
          color: #93a1b5;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.35px;
        }

        .ca-menu-heading {
          margin: 0 0 12px 12px;
          color: #9aa8bb;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .ca-navigation {
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
          overflow-y: auto;
          padding-right: 3px;
        }

        .ca-navigation::-webkit-scrollbar {
          width: 4px;
        }

        .ca-navigation::-webkit-scrollbar-thumb {
          background: #dce6f3;
          border-radius: 5px;
        }

        .ca-menu-item {
          position: relative;
          width: 100%;
          min-height: 46px;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 11px 13px;
          overflow: hidden;
          border: 1px solid transparent;
          border-radius: 11px;
          background: transparent;
          color: #718198;
          text-align: left;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .ca-menu-item:hover {
          color: #2563eb;
          background: #f0f6ff;
          border-color: #e1edff;
          transform: translateX(4px);
        }

        .ca-menu-item.active {
          color: #2563eb;
          border-color: #dceaff;
          background: linear-gradient(100deg, #eaf2ff, #f1fbff);
          box-shadow: inset 3px 0 0 #3478f6;
        }

        .ca-menu-icon {
          width: 25px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          font-size: 17px;
          transition: transform 0.25s ease;
        }

        .ca-menu-item:hover .ca-menu-icon {
          transform: scale(1.15);
        }

        .ca-sidebar-bottom {
          padding-top: 19px;
          margin-top: 15px;
          border-top: 1px solid var(--ca-border);
        }

        .ca-admin-label {
          margin: 0 0 9px;
          color: #98a6b9;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .ca-admin-email {
          margin: 0 0 15px;
          color: #53647d;
          font-size: 11px;
          overflow-wrap: anywhere;
          line-height: 1.6;
        }

        .ca-logout-button {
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
          transition: all 0.25s ease;
        }

        .ca-logout-button:hover {
          border-color: #ffbdc8;
          background: #ffeaee;
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(224, 82, 105, 0.09);
        }

        /* MAIN CONTENT */

        .ca-main {
          flex: 1;
          min-width: 0;
          min-height: 100vh;
          padding: 30px 38px 45px;
        }

        .ca-header {
          min-height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding-bottom: 23px;
          margin-bottom: 29px;
          border-bottom: 1px solid var(--ca-border);
        }

        .ca-header-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .ca-page-title {
          margin: 0;
          color: #172b4d;
          font-size: 23px;
          font-weight: 750;
          letter-spacing: -0.5px;
        }

        .ca-page-subtitle {
          margin: 6px 0 0;
          color: var(--ca-muted);
          font-size: 12px;
        }

        .ca-header-right {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .ca-header-status {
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
          letter-spacing: 1px;
        }

        .ca-profile {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #53647d;
          font-size: 12px;
          font-weight: 600;
        }

        .ca-avatar {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border: 1px solid #cfe0ff;
          border-radius: 12px;
          background: linear-gradient(135deg, #3478f6, #06b6d4);
          color: white;
          font-weight: 800;
          font-size: 16px;
          box-shadow: 0 4px 13px rgba(37, 99, 235, 0.17);
        }

        /* MOBILE MENU */

        .ca-mobile-menu-button,
        .ca-sidebar-close,
        .ca-sidebar-backdrop {
          display: none;
        }

        /* OVERVIEW */

        .ca-overview {
          width: 100%;
          animation: ca-page-enter 0.45s ease both;
        }

        /* HERO */

        .ca-hero {
          position: relative;
          min-height: 310px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          overflow: hidden;
          padding: 38px 42px;
          margin-bottom: 38px;
          border: 1px solid #d9e9ff;
          border-radius: 21px;
          background:
            radial-gradient(
              circle at 78% 45%,
              rgba(6, 182, 212, 0.13),
              transparent 31%
            ),
            linear-gradient(115deg, #ffffff, #edf5ff 58%, #e7faff);
          box-shadow: 0 15px 45px rgba(38, 91, 155, 0.08);
        }

        .ca-hero-content {
          position: relative;
          z-index: 3;
          max-width: 570px;
        }

        .ca-hero-tag {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 12px;
          margin-bottom: 18px;
          border: 1px solid #ccecff;
          border-radius: 30px;
          background: #f0fbff;
          color: #0785ae;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.7px;
        }

        .ca-live-dot {
          width: 7px;
          height: 7px;
          display: inline-block;
          flex-shrink: 0;
          border-radius: 50%;
          background: #24c58a;
          box-shadow: 0 0 9px rgba(36, 197, 138, 0.5);
          animation: ca-pulse 2s infinite;
        }

        .ca-hero h1 {
          margin: 0;
          color: #172b4d;
          font-size: clamp(32px, 4.3vw, 50px);
          font-weight: 850;
          line-height: 1.12;
          letter-spacing: -1.8px;
        }

        .ca-hero h1 span {
          color: #3478f6;
          text-shadow: 0 5px 20px rgba(52, 120, 246, 0.12);
        }

        .ca-hero p {
          max-width: 490px;
          margin: 16px 0 23px;
          color: #718198;
          font-size: 13px;
          line-height: 1.8;
        }

        .ca-hero-button {
          display: inline-flex;
          align-items: center;
          gap: 13px;
          padding: 13px 19px;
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

        .ca-hero-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 28px rgba(52, 120, 246, 0.3);
        }

        .ca-hero-button span {
          font-size: 18px;
          line-height: 12px;
          transition: transform 0.25s ease;
        }

        .ca-hero-button:hover span {
          transform: translateX(4px);
        }

        .ca-hero-decoration {
          position: absolute;
          width: 310px;
          height: 310px;
          top: -165px;
          right: 100px;
          border: 1px solid rgba(52, 120, 246, 0.1);
          border-radius: 50%;
          pointer-events: none;
        }

        /* ANIMATED HERO ORBIT */

        .ca-hero-visual {
          position: relative;
          width: 280px;
          min-width: 220px;
          height: 250px;
          display: grid;
          place-items: center;
          z-index: 2;
        }

        .ca-orbit {
          position: absolute;
          border: 1px solid rgba(52, 120, 246, 0.24);
          border-radius: 50%;
          animation: ca-orbit-spin 16s linear infinite;
        }

        .ca-orbit-one {
          width: 225px;
          height: 225px;
        }

        .ca-orbit-two {
          width: 170px;
          height: 170px;
          border-color: rgba(6, 182, 212, 0.3);
          animation-direction: reverse;
          animation-duration: 12s;
        }

        .ca-orbit-three {
          width: 275px;
          height: 105px;
          transform: rotate(-35deg);
          border-color: rgba(52, 120, 246, 0.25);
        }

        .ca-core {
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
          animation: ca-core-float 4s ease-in-out infinite;
        }

        .ca-core span {
          font-size: 37px;
          line-height: 39px;
        }

        .ca-core small {
          margin-top: 2px;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 2px;
        }

        .ca-floating-node {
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
          animation: ca-node-float 3.5s ease-in-out infinite;
        }

        .ca-node-one {
          top: 22px;
          right: 43px;
        }

        .ca-node-two {
          bottom: 30px;
          left: 35px;
          animation-delay: 0.8s;
        }

        .ca-node-three {
          top: 100px;
          right: 5px;
          animation-delay: 1.4s;
        }

        /* SECTION HEADINGS */

        .ca-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 19px;
        }

        .ca-eyebrow {
          display: block;
          margin-bottom: 7px;
          color: #3478f6;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.8px;
        }

        .ca-section-heading h2 {
          margin: 0;
          color: #172b4d;
          font-size: 21px;
          font-weight: 750;
        }

        .ca-section-heading p {
          margin: 5px 0 0;
          color: var(--ca-muted);
          font-size: 11px;
        }

        .ca-overview-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border: 1px solid var(--ca-border);
          border-radius: 30px;
          background: white;
          color: #718198;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        /* STATISTICS CARDS */

        .ca-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
        }

        .ca-stat-card {
          position: relative;
          min-width: 0;
          overflow: hidden;
          padding: 19px;
          border: 1px solid var(--ca-border);
          border-radius: 15px;
          background: white;
          box-shadow: 0 5px 20px rgba(31, 65, 114, 0.045);
          transition: all 0.28s ease;
        }

        .ca-stat-card:hover {
          transform: translateY(-7px);
          border-color: #c9ddff;
          background: #ffffff;
          box-shadow: 0 13px 30px rgba(37, 99, 235, 0.1);
        }

        .ca-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
        }

        .ca-stat-icon {
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          border: 1px solid #e0ebff;
          border-radius: 12px;
          background: #eff5ff;
          font-size: 21px;
          transition: transform 0.3s ease;
        }

        .ca-stat-card:hover .ca-stat-icon {
          transform: scale(1.1) rotate(-5deg);
        }

        .ca-stat-indicator {
          color: #9aa8bb;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1.1px;
        }

        .ca-stat-value {
          color: #3478f6;
          font-size: 32px;
          font-weight: 850;
          line-height: 1.1;
          letter-spacing: -1px;
        }

        .ca-stat-card h3 {
          margin: 8px 0 5px;
          color: #334763;
          font-size: 12px;
          font-weight: 700;
        }

        .ca-stat-card p {
          margin: 0;
          color: #93a1b5;
          font-size: 10px;
        }

        .ca-stat-line {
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
          opacity: 0.65;
          transform: scaleX(0.35);
          transform-origin: left;
          transition: transform 0.3s ease;
        }

        .ca-stat-card:hover .ca-stat-line {
          transform: scaleX(1);
        }

        .ca-stat-cyan .ca-stat-icon {
          background: #e9fbff;
        }

        .ca-stat-purple .ca-stat-icon {
          background: #f3efff;
        }

        .ca-stat-orange .ca-stat-icon {
          background: #fff4e9;
        }

        .ca-stat-cyan .ca-stat-value {
          color: #089bb5;
        }

        .ca-stat-purple .ca-stat-value {
          color: #8b5cf6;
        }

        .ca-stat-orange .ca-stat-value {
          color: #ea8a31;
        }

        /* LOWER PANELS */

        .ca-bottom-grid {
          display: grid;
          grid-template-columns: 1.45fr 0.8fr;
          gap: 18px;
          margin-top: 22px;
        }

        .ca-panel {
          min-width: 0;
          padding: 23px;
          border: 1px solid var(--ca-border);
          border-radius: 15px;
          background: white;
          box-shadow: 0 5px 20px rgba(31, 65, 114, 0.045);
          transition: box-shadow 0.25s ease, transform 0.25s ease;
        }

        .ca-panel:hover {
          box-shadow: 0 9px 27px rgba(31, 65, 114, 0.075);
        }

        .ca-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 25px;
        }

        .ca-panel-heading h3,
        .ca-identity-panel h3 {
          margin: 0;
          color: #172b4d;
          font-size: 17px;
        }

        .ca-status-pill {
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

        .ca-system-content {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 17px;
          border: 1px solid #e2efff;
          border-radius: 12px;
          background: #f5f9ff;
        }

        .ca-system-icon {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: #e6f5ff;
          color: #089bb5;
          font-size: 23px;
        }

        .ca-system-content h4 {
          margin: 0 0 5px;
          color: #334763;
          font-size: 13px;
        }

        .ca-system-content p {
          margin: 0;
          color: #8291a8;
          font-size: 11px;
          line-height: 1.6;
        }

        .ca-system-footer {
          display: flex;
          align-items: center;
          gap: 9px;
          padding-top: 17px;
          margin-top: 17px;
          border-top: 1px solid var(--ca-border);
          color: #159768;
          font-size: 11px;
          font-weight: 650;
        }

        .ca-identity-panel {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .ca-identity-avatar {
          width: 65px;
          height: 65px;
          display: grid;
          place-items: center;
          margin: 10px 0 12px;
          border: 1px solid #d3e5ff;
          border-radius: 20px;
          background: linear-gradient(135deg, #3478f6, #089fc0);
          color: white;
          font-size: 25px;
          font-weight: 850;
          box-shadow: 0 6px 20px rgba(52, 120, 246, 0.2);
          transition: transform 0.3s ease;
        }

        .ca-identity-panel:hover .ca-identity-avatar {
          transform: translateY(-4px) rotate(4deg);
        }

        .ca-identity-panel p {
          max-width: 100%;
          margin: 9px 0 15px;
          color: #8796aa;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .ca-identity-role {
          padding: 8px 12px;
          border: 1px solid #dceaff;
          border-radius: 30px;
          background: #f0f6ff;
          color: #3478f6;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 0.8px;
        }

        .ca-coming-soon {
          min-height: 250px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          animation: ca-page-enter 0.4s ease both;
        }

        .ca-coming-icon {
          margin-bottom: 15px;
          font-size: 45px;
          filter: drop-shadow(0 5px 12px rgba(52, 120, 246, 0.15));
        }

        .ca-coming-soon h2 {
          margin: 5px 0 9px;
          color: #172b4d;
        }

        .ca-coming-soon p {
          color: var(--ca-muted);
          font-size: 13px;
        }

        /* ANIMATIONS */

        .ca-animate {
          animation: ca-fade-up 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }

        .ca-delay-one {
          animation-delay: 0.12s;
        }

        .ca-delay-two {
          animation-delay: 0.22s;
        }

        .ca-delay-three {
          animation-delay: 0.32s;
        }

        @keyframes ca-fade-up {
          from {
            opacity: 0;
            transform: translateY(19px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ca-page-enter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ca-pulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 9px rgba(36, 197, 138, 0.5);
          }
          50% {
            opacity: 0.55;
            box-shadow: 0 0 3px rgba(36, 197, 138, 0.2);
          }
        }

        @keyframes ca-orbit-spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes ca-core-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }

        @keyframes ca-node-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-7px);
          }
        }

        /* TABLET */

        @media (max-width: 1100px) {
          .ca-sidebar {
            width: 235px;
            min-width: 235px;
          }

          .ca-main {
            padding: 26px 25px 40px;
          }

          .ca-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .ca-hero {
            padding: 32px;
          }

          .ca-hero-visual {
            transform: scale(0.83);
            transform-origin: center right;
          }
        }

        /* MOBILE */

        @media (max-width: 760px) {
          .cabinory-admin {
            display: block;
          }

          .ca-sidebar {
            position: fixed;
            top: 0;
            bottom: 0;
            left: 0;
            width: min(285px, 86vw);
            min-width: 0;
            height: 100dvh;
            transform: translateX(-105%);
            transition: transform 0.3s ease;
            z-index: 100;
          }

          .ca-menu-open .ca-sidebar {
            transform: translateX(0);
          }

          .ca-sidebar-close {
            width: 32px;
            height: 32px;
            display: grid;
            place-items: center;
            margin-left: auto;
            border: 1px solid var(--ca-border);
            border-radius: 8px;
            background: transparent;
            color: #52647d;
            font-size: 19px;
            cursor: pointer;
          }

          .ca-sidebar-backdrop {
            position: fixed;
            inset: 0;
            z-index: 90;
            display: block;
            border: none;
            background: rgba(22, 39, 65, 0.35);
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.3s ease, visibility 0.3s ease;
          }

          .ca-menu-open .ca-sidebar-backdrop {
            opacity: 1;
            visibility: visible;
          }

          .ca-main {
            width: 100%;
            min-height: 100vh;
            padding: 22px 19px 35px;
          }

          .ca-mobile-menu-button {
            width: 39px;
            height: 39px;
            display: grid;
            place-items: center;
            flex-shrink: 0;
            border: 1px solid #dceaff;
            border-radius: 10px;
            background: #eff6ff;
            color: #3478f6;
            font-size: 20px;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .ca-mobile-menu-button:hover {
            background: #e0edff;
            transform: scale(1.04);
          }

          .ca-header {
            margin-bottom: 23px;
            padding-bottom: 18px;
          }

          .ca-header-status {
            display: none;
          }

          .ca-hero {
            min-height: 280px;
            padding: 27px;
          }

          .ca-hero-visual {
            position: absolute;
            right: -60px;
            bottom: -40px;
            opacity: 0.35;
            transform: scale(0.85);
            pointer-events: none;
          }

          .ca-hero-content {
            max-width: 100%;
          }

          .ca-hero h1 {
            font-size: 38px;
          }

          .ca-bottom-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 480px) {
          .ca-main {
            padding: 18px 13px 28px;
          }

          .ca-page-title {
            font-size: 19px;
          }

          .ca-page-subtitle {
            font-size: 10px;
          }

          .ca-profile span {
            display: none;
          }

          .ca-header {
            gap: 8px;
          }

          .ca-header-right {
            gap: 8px;
          }

          .ca-hero {
            min-height: 275px;
            padding: 22px 18px;
            margin-bottom: 30px;
          }

          .ca-hero h1 {
            font-size: 34px;
          }

          .ca-hero p {
            font-size: 11px;
          }

          .ca-hero-visual {
            right: -110px;
            opacity: 0.24;
          }

          .ca-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .ca-stat-card {
            padding: 13px;
          }

          .ca-stat-top {
            margin-bottom: 15px;
          }

          .ca-stat-icon {
            width: 37px;
            height: 37px;
            font-size: 18px;
          }

          .ca-stat-value {
            font-size: 26px;
          }

          .ca-stat-card h3 {
            font-size: 11px;
          }

          .ca-stat-card p {
            font-size: 9px;
          }

          .ca-section-heading {
            align-items: flex-start;
          }

          .ca-section-heading h2 {
            font-size: 18px;
          }

          .ca-overview-badge {
            display: none;
          }

          .ca-panel {
            padding: 17px;
          }

          .ca-system-content {
            padding: 13px;
          }
        }

        /* REDUCED MOTION ACCESSIBILITY */

        @media (prefers-reduced-motion: reduce) {
          .cabinory-admin *,
          .cabinory-admin *::before,
          .cabinory-admin *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }

      `}</style>

      {/* MOBILE SIDEBAR BACKDROP */}

      <button
        className="ca-sidebar-backdrop"
        type="button"
        aria-label="Close navigation menu"
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* SIDEBAR */}

      <aside className="ca-sidebar">

        <div className="ca-brand">
          <div className="ca-brand-symbol">C</div>

          <div>
            <h2 className="ca-brand-name">CABINORY</h2>
            <span className="ca-brand-subtitle">
              LAB MANAGEMENT SYSTEM
            </span>
          </div>

          <button
            className="ca-sidebar-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            ×
          </button>
        </div>

        <p className="ca-menu-heading">MAIN NAVIGATION</p>

        <nav className="ca-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => handleNavigation(item.name)}
              className={`ca-menu-item ${
                activePage === item.name ? "active" : ""
              }`}
              aria-current={
                activePage === item.name ? "page" : undefined
              }
            >
              <span className="ca-menu-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="ca-sidebar-bottom">
          <p className="ca-admin-label">SIGNED IN AS ADMIN</p>

          <p className="ca-admin-email">{email}</p>

          <button
            className="ca-logout-button"
            type="button"
            onClick={onLogout}
          >
            <span>↪</span>
            Logout
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="ca-main">

        <header className="ca-header">

          <div className="ca-header-left">

            <button
              className="ca-mobile-menu-button"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              ☰
            </button>

            <div>
              <h2 className="ca-page-title">{activePage}</h2>

              <p className="ca-page-subtitle">
                CABINORY / Administration / {activePage}
              </p>
            </div>

          </div>

          <div className="ca-header-right">

            <div className="ca-header-status">
              <span className="ca-live-dot" />
              SYSTEM ONLINE
            </div>

            <div className="ca-profile">
              <div className="ca-avatar">A</div>
              <span>Administrator</span>
            </div>

          </div>

        </header>

        {/* SELECTED DASHBOARD MODULE */}

        <div key={activePage} className="ca-module-transition">
          {renderPage()}
        </div>

      </main>

      <style>{`
        .ca-module-transition {
          animation: ca-page-enter 0.35s ease both;
        }
      `}</style>

    </div>
  );
}
