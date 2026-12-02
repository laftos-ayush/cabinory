
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  getDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

// ==========================================
// STUDENT BOOKING MANAGEMENT
// ==========================================

export default function StudentBookings({ uid, email }) {
  const [labs, setLabs] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [studentName, setStudentName] = useState("");

  const [selectedLab, setSelectedLab] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState("");
  const [purpose, setPurpose] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("All");

  // ==========================================
  // DATE HELPER
  // ==========================================

  function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function formatDate(date) {
    if (!date) return "—";

    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  // ==========================================
  // LOAD STUDENT AND BOOKING DATA
  // ==========================================

  useEffect(() => {
    if (uid) {
      loadData();
    }
  }, [uid]);

  async function loadData() {
    try {
      setLoading(true);

      const [profileSnapshot, labSnapshot, bookingSnapshot] =
        await Promise.all([
          getDoc(doc(db, "users", uid)),
          getDocs(collection(db, "labs")),
          getDocs(
            query(
              collection(db, "bookings"),
              where("studentId", "==", uid)
            )
          ),
        ]);

      const profile = profileSnapshot.exists()
        ? profileSnapshot.data()
        : {};

      setStudentName(profile.name || "");

      const labList = labSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setLabs(labList);

      const bookingList = bookingSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setBookings(
        bookingList.sort((a, b) =>
          (b.bookingDate || "").localeCompare(a.bookingDate || "")
        )
      );

      // Load availability schedules for all laboratories
      const scheduleResults = await Promise.all(
        labList.map(async (lab) => {
          const snapshot = await getDocs(
            collection(db, "labs", lab.id, "availability")
          );

          return snapshot.docs.map((item) => ({
            id: item.id,
            labId: lab.id,
            labName: lab.labName || lab.name || "Laboratory",
            ...item.data(),
          }));
        })
      );

      setSchedules(scheduleResults.flat());
    } catch (error) {
      console.error("Error loading student bookings:", error);
      alert("Unable to load booking information. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // AVAILABLE SCHEDULES
  // ==========================================

  const availableSchedules = useMemo(() => {
    return schedules.filter((schedule) => {
      if (
        schedule.type !== "Available" ||
        !schedule.scheduleDate ||
        schedule.scheduleDate < getToday()
      ) {
        return false;
      }

      const hasUnavailableConflict = schedules.some((other) => {
        if (
          other.labId !== schedule.labId ||
          other.scheduleDate !== schedule.scheduleDate ||
          other.type !== "Unavailable" ||
          !other.startTime ||
          !other.endTime
        ) {
          return false;
        }

        return (
          schedule.startTime < other.endTime &&
          schedule.endTime > other.startTime
        );
      });

      return !hasUnavailableConflict;
    });
  }, [schedules]);

  const labSchedules = availableSchedules.filter(
    (schedule) => schedule.labId === selectedLab
  );

  // ==========================================
  // STATUS COLORS
  // ==========================================

  function getStatusColor(status) {
    switch (status) {
      case "Pending":
        return "#d97706";
      case "Approved":
        return "#15803d";
      case "Rejected":
        return "#dc2626";
      case "Completed":
        return "#2563eb";
      case "Cancelled":
        return "#64748b";
      default:
        return "#64748b";
    }
  }

  // ==========================================
  // SUBMIT BOOKING
  // ==========================================

  async function handleSubmit(e) {
    e.preventDefault();

    if (!uid || !email) {
      alert("Your student account information is missing.");
      return;
    }

    if (!studentName.trim()) {
      alert(
        "Your student name is missing from your user profile. Please contact the administrator."
      );
      return;
    }

    const lab = labs.find((item) => item.id === selectedLab);

    const schedule = availableSchedules.find(
      (item) => item.id === selectedSchedule && item.labId === selectedLab
    );

    if (!lab || !schedule) {
      alert("Please select a valid laboratory and available time slot.");
      return;
    }

    if (!purpose.trim()) {
      alert("Please enter the purpose of your booking.");
      return;
    }

    if (schedule.scheduleDate < getToday()) {
      alert("You cannot book a past date.");
      return;
    }

    // Check if the same student already has an active request
    // for the exact same laboratory and time slot.
    const duplicate = bookings.some((booking) => {
      return (
        booking.labId === selectedLab &&
        booking.bookingDate === schedule.scheduleDate &&
        booking.startTime === schedule.startTime &&
        booking.endTime === schedule.endTime &&
        ["Pending", "Approved"].includes(booking.status)
      );
    });

    if (duplicate) {
      alert("You already have an active booking for this time slot.");
      return;
    }

    try {
      setSubmitting(true);

      await addDoc(collection(db, "bookings"), {
        studentId: uid,
        studentName: studentName.trim(),
        studentEmail: email,

        labId: lab.id,
        labName: lab.labName || lab.name || "Laboratory",

        bookingDate: schedule.scheduleDate,
        startTime: schedule.startTime,
        endTime: schedule.endTime,

        purpose: purpose.trim(),

        status: "Pending",

        computerId: null,
        computerName: null,

        adminNote: "",

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      alert("Booking request submitted successfully!");

      setSelectedLab("");
      setSelectedSchedule("");
      setPurpose("");

      await loadData();
    } catch (error) {
      console.error("Error submitting booking:", error);
      alert(
        "Unable to submit booking. Please check your account details and Firestore rules."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // CANCEL PENDING BOOKING
  // ==========================================

  async function handleCancel(booking) {
    if (booking.status !== "Pending") return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking request?"
    );

    if (!confirmed) return;

    try {
      await updateDoc(doc(db, "bookings", booking.id), {
        status: "Cancelled",
        updatedAt: serverTimestamp(),
      });

      alert("Booking cancelled successfully.");

      await loadData();
    } catch (error) {
      console.error("Error cancelling booking:", error);
      alert("Unable to cancel this booking. Please try again.");
    }
  }

  // ==========================================
  // FILTER BOOKINGS
  // ==========================================

  const filteredBookings = bookings.filter((booking) => {
    return filter === "All" || booking.status === filter;
  });

  // ==========================================
  // STYLES
  // ==========================================

  const inputStyle = {
    width: "100%",
    padding: "11px 13px",
    border: "1px solid #dbe3ef",
    borderRadius: "9px",
    background: "#ffffff",
    color: "#334155",
    fontSize: "13px",
    boxSizing: "border-box",
  };

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "13px",
    padding: "18px",
    minWidth: "0",
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div style={{ color: "#172b4d", width: "100%" }}>

      {/* HEADER */}

      <div style={{ marginBottom: "23px" }}>
        <h2 style={{ margin: 0, fontSize: "24px" }}>
          My Laboratory Bookings
        </h2>

        <p style={{ color: "#8291a8", fontSize: "13px" }}>
          Request laboratory time slots and track your booking status.
        </p>
      </div>

      {/* BOOKING FORM */}

      <section style={{ ...cardStyle, marginBottom: "23px" }}>
        <h3 style={{ marginTop: 0, fontSize: "17px" }}>
          📅 Request a New Booking
        </h3>

        {loading ? (
          <p>Loading available laboratories...</p>
        ) : (
          <form onSubmit={handleSubmit}>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              <div>
                <label style={{ display: "block", marginBottom: "7px", fontSize: "13px", fontWeight: "600" }}>
                  Select Laboratory *
                </label>

                <select
                  value={selectedLab}
                  onChange={(e) => {
                    setSelectedLab(e.target.value);
                    setSelectedSchedule("");
                  }}
                  required
                  style={inputStyle}
                >
                  <option value="">Choose a laboratory</option>

                  {labs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.labName || lab.name || "Laboratory"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "7px", fontSize: "13px", fontWeight: "600" }}>
                  Available Date and Time *
                </label>

                <select
                  value={selectedSchedule}
                  onChange={(e) => setSelectedSchedule(e.target.value)}
                  required
                  disabled={!selectedLab}
                  style={inputStyle}
                >
                  <option value="">Choose an available slot</option>

                  {labSchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {formatDate(schedule.scheduleDate)} |{" "}
                      {schedule.startTime} – {schedule.endTime}
                    </option>
                  ))}
                </select>

                {selectedLab && labSchedules.length === 0 && (
                  <p style={{ color: "#d97706", fontSize: "12px" }}>
                    No available time slots are currently listed for this laboratory.
                  </p>
                )}
              </div>
            </div>

            <div style={{ marginTop: "17px" }}>
              <label style={{ display: "block", marginBottom: "7px", fontSize: "13px", fontWeight: "600" }}>
                Purpose of Booking *
              </label>

              <textarea
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Explain why you need to book the laboratory..."
                rows="3"
                required
                maxLength={500}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || loading}
              style={{
                marginTop: "17px",
                padding: "11px 19px",
                border: "none",
                borderRadius: "9px",
                background: "#3478f6",
                color: "#ffffff",
                fontWeight: "700",
                cursor: "pointer",
                opacity: submitting ? 0.6 : 1,
              }}
            >
              {submitting ? "Submitting..." : "Submit Booking Request →"}
            </button>
          </form>
        )}
      </section>

      {/* BOOKING HISTORY */}

      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "17px",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "17px" }}>
            My Booking Requests
          </h3>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ ...inputStyle, width: "auto", minWidth: "145px" }}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <p>Loading your bookings...</p>
        ) : filteredBookings.length === 0 ? (
          <div
            style={{
              padding: "35px 15px",
              textAlign: "center",
              color: "#8291a8",
              background: "#f8fafc",
              borderRadius: "10px",
            }}
          >
            <div style={{ fontSize: "30px" }}>📅</div>
            <p>No booking requests found.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "13px" }}>
            {filteredBookings.map((booking) => (
              <div
                key={booking.id}
                style={{
                  padding: "16px",
                  border: "1px solid #e5edf7",
                  borderRadius: "11px",
                  background: "#fbfdff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginBottom: "12px",
                  }}
                >
                  <strong>{booking.labName || "Laboratory"}</strong>

                  <span
                    style={{
                      color: getStatusColor(booking.status),
                      background: `${getStatusColor(booking.status)}15`,
                      padding: "5px 10px",
                      borderRadius: "20px",
                      fontSize: "11px",
                      fontWeight: "700",
                    }}
                  >
                    {booking.status}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "12px",
                    fontSize: "12px",
                    color: "#64748b",
                  }}
                >
                  <div>
                    <strong style={{ color: "#334155" }}>Date</strong>
                    <div>{formatDate(booking.bookingDate)}</div>
                  </div>

                  <div>
                    <strong style={{ color: "#334155" }}>Time</strong>
                    <div>
                      {booking.startTime} – {booking.endTime}
                    </div>
                  </div>

                  <div>
                    <strong style={{ color: "#334155" }}>Allocated Computer</strong>
                    <div>{booking.computerName || "Awaiting allocation"}</div>
                  </div>
                </div>

                <div style={{ marginTop: "12px", fontSize: "12px" }}>
                  <strong>Purpose: </strong>
                  {booking.purpose || "—"}
                </div>

                {booking.adminNote && (
                  <div
                    style={{
                      marginTop: "11px",
                      padding: "10px",
                      background: "#f1f5f9",
                      borderRadius: "7px",
                      fontSize: "12px",
                    }}
                  >
                    <strong>Admin Note: </strong>
                    {booking.adminNote}
                  </div>
                )}

                {booking.status === "Pending" && (
                  <button
                    type="button"
                    onClick={() => handleCancel(booking)}
                    style={{
                      marginTop: "13px",
                      padding: "8px 12px",
                      border: "1px solid #fecaca",
                      borderRadius: "7px",
                      background: "#fff1f2",
                      color: "#dc2626",
                      fontWeight: "600",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Cancel Request
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
