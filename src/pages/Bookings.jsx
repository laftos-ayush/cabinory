
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

// ==========================================
// ADMIN BOOKINGS MANAGEMENT
// ==========================================

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [computers, setComputers] = useState([]);
  const [laboratories, setLaboratories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedComputerId, setSelectedComputerId] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // LOAD DATA
  // ==========================================

  async function loadData() {
    try {
      setLoading(true);

      const [bookingSnapshot, computerSnapshot, labSnapshot] =
        await Promise.all([
          getDocs(collection(db, "bookings")),
          getDocs(collection(db, "computers")),
          getDocs(collection(db, "labs")),
        ]);

      setBookings(
        bookingSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setComputers(
        computerSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setLaboratories(
        labSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (error) {
      console.error("Error loading bookings:", error);
      alert("Unable to load booking data. Check your Firestore rules.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // FILTER BOOKINGS
  // ==========================================

  const filteredBookings = useMemo(() => {
    return bookings
      .filter((booking) => {
        const matchesStatus =
          statusFilter === "All" || booking.status === statusFilter;

        const searchText = search.toLowerCase();

        const matchesSearch =
          (booking.studentName || "").toLowerCase().includes(searchText) ||
          (booking.studentEmail || "").toLowerCase().includes(searchText) ||
          (booking.labName || "").toLowerCase().includes(searchText) ||
          (booking.purpose || "").toLowerCase().includes(searchText) ||
          (booking.computerName || "").toLowerCase().includes(searchText);

        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        const dateA = a.bookingDate || "";
        const dateB = b.bookingDate || "";
        return dateB.localeCompare(dateA);
      });
  }, [bookings, search, statusFilter]);

  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const pendingCount = bookings.filter(
    (booking) => booking.status === "Pending"
  ).length;

  const approvedCount = bookings.filter(
    (booking) => booking.status === "Approved"
  ).length;

  const rejectedCount = bookings.filter(
    (booking) => booking.status === "Rejected"
  ).length;

  const completedCount = bookings.filter(
    (booking) => booking.status === "Completed"
  ).length;

  // ==========================================
  // AVAILABLE COMPUTERS
  // ==========================================

  const availableComputers = useMemo(() => {
    if (!selectedBooking) return [];

    return computers.filter((computer) => {
      if (
        computer.labId !== selectedBooking.labId ||
        computer.status !== "Working"
      ) {
        return false;
      }

      // Prevent overlapping approved bookings
      const hasConflict = bookings.some((booking) => {
        if (
          booking.id === selectedBooking.id ||
          booking.status !== "Approved" ||
          booking.computerId !== computer.id ||
          booking.bookingDate !== selectedBooking.bookingDate
        ) {
          return false;
        }

        return (
          selectedBooking.startTime < booking.endTime &&
          selectedBooking.endTime > booking.startTime
        );
      });

      return !hasConflict;
    });
  }, [computers, bookings, selectedBooking]);

  // ==========================================
  // OPEN APPROVAL MODAL
  // ==========================================

  function openApproval(booking) {
    setSelectedBooking(booking);
    setSelectedComputerId("");
    setAdminNote(booking.adminNote || "");
  }

  function closeApproval() {
    setSelectedBooking(null);
    setSelectedComputerId("");
    setAdminNote("");
  }

  // ==========================================
  // APPROVE BOOKING
  // ==========================================

  async function handleApprove(e) {
    e.preventDefault();

    if (!selectedBooking) return;

    if (!selectedComputerId) {
      alert("Please select a computer.");
      return;
    }

    const computer = computers.find(
      (item) => item.id === selectedComputerId
    );

    if (!computer || computer.status !== "Working") {
      alert("The selected computer is not available.");
      return;
    }

    if (computer.labId !== selectedBooking.labId) {
      alert("Please select a computer from the requested laboratory.");
      return;
    }

    // Check overlapping approved bookings again before saving
    const conflict = bookings.some((booking) => {
      if (
        booking.id === selectedBooking.id ||
        booking.status !== "Approved" ||
        booking.computerId !== computer.id ||
        booking.bookingDate !== selectedBooking.bookingDate
      ) {
        return false;
      }

      return (
        selectedBooking.startTime < booking.endTime &&
        selectedBooking.endTime > booking.startTime
      );
    });

    if (conflict) {
      alert(
        "This computer already has an approved booking during the selected time."
      );
      return;
    }

    try {
      setSaving(true);

      await updateDoc(doc(db, "bookings", selectedBooking.id), {
        status: "Approved",
        computerId: computer.id,
        computerName: computer.computerName,
        adminNote: adminNote.trim(),
        updatedAt: serverTimestamp(),
      });

      alert("Booking approved successfully.");

      closeApproval();
      await loadData();
    } catch (error) {
      console.error("Error approving booking:", error);
      alert("Unable to approve booking. Please check your Firestore rules.");
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // REJECT BOOKING
  // ==========================================

  async function handleReject(booking) {
    if (booking.status !== "Pending") return;

    const note = window.prompt(
      "Enter a rejection reason (optional):",
      booking.adminNote || ""
    );

    if (note === null) return;

    const confirmed = window.confirm(
      `Are you sure you want to reject ${booking.studentName}'s booking?`
    );

    if (!confirmed) return;

    try {
      await updateDoc(doc(db, "bookings", booking.id), {
        status: "Rejected",
        computerId: null,
        computerName: null,
        adminNote: note.trim(),
        updatedAt: serverTimestamp(),
      });

      alert("Booking rejected successfully.");
      await loadData();
    } catch (error) {
      console.error("Error rejecting booking:", error);
      alert("Unable to reject booking. Check your Firestore rules.");
    }
  }

  // ==========================================
  // MARK BOOKING COMPLETED
  // ==========================================

  async function handleComplete(booking) {
    if (booking.status !== "Approved") return;

    const confirmed = window.confirm(
      "Mark this booking as completed?"
    );

    if (!confirmed) return;

    try {
      await updateDoc(doc(db, "bookings", booking.id), {
        status: "Completed",
        updatedAt: serverTimestamp(),
      });

      alert("Booking marked as completed.");
      await loadData();
    } catch (error) {
      console.error("Error completing booking:", error);
      alert("Unable to update booking. Check your Firestore rules.");
    }
  }

  // ==========================================
  // STATUS COLORS
  // ==========================================

  function statusColor(status) {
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
  // STYLES
  // ==========================================

  const inputStyle = {
  width: "100%",
  padding: "11px 13px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  fontSize: "13px",
  outline: "none",
  boxSizing: "border-box",
  background: "#ffffff",
  color: "#1e293b",
};

  const buttonStyle = {
    padding: "8px 12px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "600",
  };

  const cardStyle = {
    background: "#ffffff",
    padding: "19px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    flex: "1",
    minWidth: "145px",
  };

  const tableCell = {
    padding: "13px 14px",
    borderBottom: "1px solid #f1f5f9",
    fontSize: "13px",
    verticalAlign: "middle",
  };

  const modalOverlay = {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "18px",
    zIndex: 1000,
    overflowY: "auto",
  };

  const modalBox = {
    background: "#ffffff",
    color: "#1e293b",
    width: "100%",
    maxWidth: "540px",
    maxHeight: "90vh",
    overflowY: "auto",
    padding: "25px",
    borderRadius: "14px",
    boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div style={{ padding: "24px", color: "#1e293b" }}>
      {/* HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "23px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "25px" }}>
            Booking Management
          </h2>

          <p style={{ color: "#64748b", marginTop: "6px" }}>
            Manage student laboratory booking requests and computer allocation.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          style={{
            ...buttonStyle,
            background: "#2563eb",
            color: "#ffffff",
            padding: "10px 16px",
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <p style={{ color: "#64748b", margin: 0, fontSize: "13px" }}>
            Total Bookings
          </p>
          <h2 style={{ margin: "9px 0 0" }}>{bookings.length}</h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#d97706", margin: 0, fontSize: "13px" }}>
            Pending
          </p>
          <h2 style={{ margin: "9px 0 0", color: "#d97706" }}>
            {pendingCount}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#15803d", margin: 0, fontSize: "13px" }}>
            Approved
          </p>
          <h2 style={{ margin: "9px 0 0", color: "#15803d" }}>
            {approvedCount}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#dc2626", margin: 0, fontSize: "13px" }}>
            Rejected
          </p>
          <h2 style={{ margin: "9px 0 0", color: "#dc2626" }}>
            {rejectedCount}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#2563eb", margin: 0, fontSize: "13px" }}>
            Completed
          </p>
          <h2 style={{ margin: "9px 0 0", color: "#2563eb" }}>
            {completedCount}
          </h2>
        </div>
      </div>

      {/* SEARCH AND FILTER */}

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student, email, laboratory..."
          style={{ ...inputStyle, flex: "1", minWidth: "220px" }}
        />

        <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        style={{
        ...inputStyle,
        maxWidth: "210px",
        color: "#1e293b",
        backgroundColor: "#ffffff",
        }}
        >
        <option value="All" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        All Statuses
        </option>
        <option value="Pending" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        Pending
        </option>
        <option value="Approved" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        Approved
        </option>
        <option value="Rejected" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        Rejected
        </option>
        <option value="Completed" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        Completed
        </option>
        <option value="Cancelled" style={{ color: "#1e293b", backgroundColor: "#ffffff" }}>
        Cancelled
        </option>
        </select>
      </div>

      {/* BOOKING TABLE */}

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          overflowX: "auto",
        }}
      >
        {loading ? (
          <p style={{ padding: "25px" }}>Loading bookings...</p>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "1050px",
            }}
          >
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {[
                  "Student",
                  "Laboratory",
                  "Booking Date",
                  "Time",
                  "Purpose",
                  "Computer",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "13px",
                      textAlign: "left",
                      fontSize: "12px",
                      color: "#475569",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td style={tableCell}>
                    <strong>{booking.studentName || "Unknown Student"}</strong>
                    <div style={{ color: "#64748b", fontSize: "11px" }}>
                      {booking.studentEmail || "—"}
                    </div>
                  </td>

                  <td style={tableCell}>
                    {booking.labName || "—"}
                  </td>

                  <td style={tableCell}>
                    {formatDate(booking.bookingDate)}
                  </td>

                  <td style={tableCell}>
                    {booking.startTime || "—"} – {booking.endTime || "—"}
                  </td>

                  <td style={{ ...tableCell, maxWidth: "180px" }}>
                    {booking.purpose || "—"}
                  </td>

                  <td style={tableCell}>
                    {booking.computerName || "Not allocated"}
                  </td>

                  <td style={tableCell}>
                    <span
                      style={{
                        background: `${statusColor(booking.status)}18`,
                        color: statusColor(booking.status),
                        padding: "5px 9px",
                        borderRadius: "20px",
                        fontSize: "11px",
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {booking.status || "Unknown"}
                    </span>
                  </td>

                  <td style={tableCell}>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {booking.status === "Pending" && (
                        <>
                          <button
                            onClick={() => openApproval(booking)}
                            style={{
                              ...buttonStyle,
                              background: "#dcfce7",
                              color: "#166534",
                            }}
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => handleReject(booking)}
                            style={{
                              ...buttonStyle,
                              background: "#fee2e2",
                              color: "#b91c1c",
                            }}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {booking.status === "Approved" && (
                        <button
                          onClick={() => handleComplete(booking)}
                          style={{
                            ...buttonStyle,
                            background: "#dbeafe",
                            color: "#1d4ed8",
                          }}
                        >
                          Complete
                        </button>
                      )}

                      {booking.status !== "Pending" &&
                        booking.status !== "Approved" && (
                          <span style={{ color: "#94a3b8", fontSize: "12px" }}>
                            No actions
                          </span>
                        )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredBookings.length === 0 && (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      padding: "40px",
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* APPROVAL AND COMPUTER ALLOCATION MODAL */}

      {selectedBooking && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3 style={{ marginTop: 0 }}>Approve Booking</h3>

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              Review the booking and allocate a working computer.
            </p>

            <div
              style={{
                background: "#f8fafc",
                padding: "15px",
                borderRadius: "9px",
                marginBottom: "18px",
                fontSize: "13px",
                lineHeight: "1.9",
              }}
            >
              <div>
                <strong>Student:</strong>{" "}
                {selectedBooking.studentName}
              </div>

              <div>
                <strong>Email:</strong>{" "}
                {selectedBooking.studentEmail}
              </div>

              <div>
                <strong>Laboratory:</strong>{" "}
                {selectedBooking.labName}
              </div>

              <div>
                <strong>Date:</strong>{" "}
                {formatDate(selectedBooking.bookingDate)}
              </div>

              <div>
                <strong>Time:</strong>{" "}
                {selectedBooking.startTime} – {selectedBooking.endTime}
              </div>

              <div>
                <strong>Purpose:</strong>{" "}
                {selectedBooking.purpose || "—"}
              </div>
            </div>

            <form onSubmit={handleApprove}>
              <label style={{ display: "block", fontWeight: "600", marginBottom: "7px", fontSize: "13px" }}>
                Allocate Computer *
              </label>

              <select
                value={selectedComputerId}
                onChange={(e) => setSelectedComputerId(e.target.value)}
                style={inputStyle}
                required
              >
                <option value="">Select a working computer</option>

                {availableComputers.map((computer) => (
                  <option key={computer.id} value={computer.id}>
                    {computer.computerName} ({computer.computerId})
                  </option>
                ))}
              </select>

              {availableComputers.length === 0 && (
                <p style={{ color: "#dc2626", fontSize: "12px" }}>
                  No working computers are available for this laboratory and
                  time slot.
                </p>
              )}

              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  margin: "18px 0 7px",
                  fontSize: "13px",
                }}
              >
                Admin Note
              </label>

              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows="3"
                placeholder="Optional note for this booking..."
                style={{
                  ...inputStyle,
                  resize: "vertical",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "22px",
                }}
              >
                <button
                  type="button"
                  onClick={closeApproval}
                  disabled={saving}
                  style={{
                    ...buttonStyle,
                    background: "#e2e8f0",
                    color: "#334155",
                    padding: "10px 16px",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || availableComputers.length === 0}
                  style={{
                    ...buttonStyle,
                    background: "#2563eb",
                    color: "#ffffff",
                    padding: "10px 16px",
                    opacity:
                      saving || availableComputers.length === 0 ? 0.6 : 1,
                  }}
                >
                  {saving ? "Approving..." : "Confirm Approval"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
