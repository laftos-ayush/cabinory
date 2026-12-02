
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  setDoc,
  query,
  where,
  serverTimestamp,
  doc,
  getDoc,
} from "firebase/firestore";

import { db, auth } from "../firebase/config";

export default function StudentAnnouncements({ uid }) {
  const [announcements, setAnnouncements] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (uid) {
      loadAnnouncements();
    } else {
      setLoading(false);
      console.error("Student UID is missing.");
    }
  }, [uid]);

  // LOAD ANNOUNCEMENTS WITH DIAGNOSTICS

  async function loadAnnouncements() {
    if (!uid) {
      console.error("Student UID is missing.");
      setLoading(false);
      return;
    }

    let currentTest = "Student account verification";

    try {
      setLoading(true);

      console.log("--------------------------------");
      console.log("CABINORY ANNOUNCEMENT DIAGNOSTICS");
      console.log("Student UID:", uid);
      console.log("AUTH EMAIL:", auth.currentUser?.email);
      console.log("AUTH PROJECT:", auth.app.options.projectId);
      console.log("FIRESTORE PROJECT:", db.app.options.projectId);
      console.log("--------------------------------");

      // TEST 0: VERIFY STUDENT PROFILE

      currentTest = "Student profile verification";

      console.log("TEST 0: Checking student Firestore profile...");

      const profileRef = doc(db, "users", uid);
      const profileSnap = await getDoc(profileRef);

      console.log("PROFILE EXISTS:", profileSnap.exists());
      console.log("PROFILE DATA:", profileSnap.data());

      console.log("TEST 0 PASSED: Student profile checked.");

      // TEST 1: DIRECT ANNOUNCEMENT DOCUMENT READ

      currentTest = "Direct announcement document read";

      console.log("TEST 1: Testing direct announcement document access...");

      const testAnnouncementRef = doc(
        db,
        "announcements",
        "R07huGdVdju9TcC3i6i6"
      );

      const testAnnouncementSnap = await getDoc(testAnnouncementRef);

      console.log(
        "DIRECT READ SUCCESS:",
        testAnnouncementSnap.exists()
      );

      if (testAnnouncementSnap.exists()) {
        console.log(
          "DIRECT READ DATA:",
          testAnnouncementSnap.data()
        );

        console.log(
          "DIRECT READ TITLE:",
          testAnnouncementSnap.data().title
        );

        console.log(
          "DIRECT READ STATUS:",
          testAnnouncementSnap.data().status
        );

        console.log(
          "DIRECT READ ASSIGNED STUDENTS:",
          testAnnouncementSnap.data().assignedStudentIds
        );
      }

      console.log("TEST 1 PASSED: Direct document read completed.");

      // TEST 2: LOAD ANNOUNCEMENTS COLLECTION

      currentTest = "Announcements collection";

      console.log("TEST 2: Testing announcements collection permission...");

      const announcementQuery = query(
        collection(db, "announcements"),
        where("status", "==", "Published"),
        where("assignedStudentIds", "array-contains", uid)
      );

      const announcementSnapshot = await getDocs(announcementQuery);

      console.log(
        "TEST 2 PASSED: Announcements query successful.",
        announcementSnapshot.size,
        "announcements found."
      );

      // TEST 3: LOAD STUDENT READ RECORDS

      currentTest = "Announcement reads collection";

      console.log("TEST 3: Testing announcementReads permission...");

      const readQuery = query(
        collection(db, "announcementReads"),
        where("studentId", "==", uid)
      );

      const readSnapshot = await getDocs(readQuery);

      console.log(
        "TEST 3 PASSED: Announcement reads query successful.",
        readSnapshot.size,
        "read records found."
      );

      // FILTER ANNOUNCEMENTS BY DATE

      const today = new Date().toLocaleDateString("en-CA");

      const announcementList = announcementSnapshot.docs
        .map((item) => ({
          id: item.id,
          ...item.data(),
        }))
        .filter((item) => {
          if (item.publicationDate && item.publicationDate > today) {
            return false;
          }

          if (item.expiryDate && item.expiryDate < today) {
            return false;
          }

          return true;
        })
        .sort((a, b) =>
          (b.publicationDate || "").localeCompare(
            a.publicationDate || ""
          )
        );

      // GET READ ANNOUNCEMENT IDS

      const studentReadIds = readSnapshot.docs.map(
        (item) => item.data().announcementId
      );

      setAnnouncements(announcementList);
      setReadIds(studentReadIds);

      console.log("--------------------------------");
      console.log("ALL ANNOUNCEMENT TESTS PASSED");
      console.log("Announcements:", announcementList.length);
      console.log("Read records:", studentReadIds.length);
      console.log("--------------------------------");

    } catch (error) {
      console.error("--------------------------------");
      console.error("ANNOUNCEMENT DIAGNOSTIC FAILED");
      console.error("Failed test:", currentTest);
      console.error("Error code:", error.code);
      console.error("Error message:", error.message);
      console.error("Full error:", error);
      console.error("--------------------------------");

      alert(
        `Permission Error in: ${currentTest}\n\nError: ${
          error.code || error.message
        }`
      );

    } finally {
      setLoading(false);
    }
  }

  // MARK ANNOUNCEMENT AS READ

  async function markAsRead(announcement) {
    if (!uid) {
      alert("Student account information is missing. Please log in again.");
      return;
    }

    if (readIds.includes(announcement.id)) {
      return;
    }

    if (markingId === announcement.id) {
      return;
    }

    const readDocumentId = `${announcement.id}_${uid}`;

    try {
      setMarkingId(announcement.id);

      await setDoc(
        doc(db, "announcementReads", readDocumentId),
        {
          announcementId: announcement.id,
          studentId: uid,
          studentName: "",
          readAt: serverTimestamp(),
        }
      );

      setReadIds((previous) =>
        previous.includes(announcement.id)
          ? previous
          : [...previous, announcement.id]
      );

      alert("Announcement marked as read!");

    } catch (error) {
      console.error("Error marking announcement as read:", error);

      alert(
        `Unable to mark announcement as read.\n${
          error.code || error.message
        }`
      );

    } finally {
      setMarkingId(null);
    }
  }

  // CATEGORY FILTERS

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        announcements
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ],
    [announcements]
  );

  // SEARCH AND FILTER

  const filteredAnnouncements = announcements.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" ||
      item.category === selectedCategory;

    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // STATISTICS

  const unreadCount = announcements.filter(
    (item) => !readIds.includes(item.id)
  ).length;

  const readCount = announcements.length - unreadCount;

  function priorityColor(priority) {
    if (priority === "Urgent") return "#dc2626";
    if (priority === "Important") return "#d97706";
    return "#64748b";
  }

  function formatDate(date) {
    if (!date) return "—";

    const parts = date.split("-");

    if (parts.length !== 3) return date;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "18px",
  };

  const buttonStyle = {
    padding: "9px 14px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "13px",
  };

  return (
    <div style={{ padding: "24px", color: "#1e293b" }}>

      {/* HEADER */}

      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: 0, fontSize: "25px" }}>
          Announcements 📢
        </h2>

        <p style={{ color: "#64748b", fontSize: "13px" }}>
          Stay updated with the latest information from your laboratory administration.
        </p>
      </div>

      {/* STATISTICS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <p style={{ color: "#64748b", margin: 0, fontSize: "13px" }}>
            Total Announcements
          </p>

          <h2 style={{ margin: "10px 0 0", color: "#2563eb" }}>
            {announcements.length}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#64748b", margin: 0, fontSize: "13px" }}>
            Unread Announcements
          </p>

          <h2 style={{ margin: "10px 0 0", color: "#dc2626" }}>
            {unreadCount}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#64748b", margin: 0, fontSize: "13px" }}>
            Read Announcements
          </p>

          <h2 style={{ margin: "10px 0 0", color: "#15803d" }}>
            {readCount}
          </h2>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}

      <div
        style={{
          ...cardStyle,
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search announcements..."
          style={{
            flex: "1 1 220px",
            padding: "11px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            color: "#1e293b",
            background: "#ffffff",
          }}
        />

        <select
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
          style={{
            minWidth: "160px",
            padding: "11px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            color: "#1e293b",
            background: "#ffffff",
          }}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All Categories" : category}
            </option>
          ))}
        </select>

        <button
          onClick={loadAnnouncements}
          style={{
            ...buttonStyle,
            background: "#e0f2fe",
            color: "#0369a1",
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* ANNOUNCEMENT LIST */}

      {loading ? (
        <div
          style={{
            ...cardStyle,
            textAlign: "center",
            padding: "35px",
          }}
        >
          Loading announcements...
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div
          style={{
            ...cardStyle,
            textAlign: "center",
            padding: "35px",
          }}
        >
          <h3>No announcements found</h3>

          <p style={{ color: "#64748b" }}>
            There are currently no announcements available for you.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "15px" }}>
          {filteredAnnouncements.map((announcement) => {
            const isRead = readIds.includes(announcement.id);
            const isMarking = markingId === announcement.id;

            return (
              <div
                key={announcement.id}
                style={{
                  ...cardStyle,
                  borderLeft: `5px solid ${
                    announcement.priority === "Urgent"
                      ? "#dc2626"
                      : announcement.priority === "Important"
                      ? "#d97706"
                      : "#2563eb"
                  }`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginBottom: "9px",
                      }}
                    >
                      <span
                        style={{
                          background: isRead ? "#dcfce7" : "#fee2e2",
                          color: isRead ? "#15803d" : "#b91c1c",
                          padding: "4px 9px",
                          borderRadius: "20px",
                          fontSize: "11px",
                          fontWeight: "700",
                        }}
                      >
                        {isRead ? "READ" : "UNREAD"}
                      </span>

                      <span
                        style={{
                          color: priorityColor(announcement.priority),
                          fontWeight: "700",
                          fontSize: "12px",
                        }}
                      >
                        {announcement.priority || "Normal"}
                      </span>

                      <span style={{ color: "#64748b", fontSize: "12px" }}>
                        {announcement.category}
                      </span>
                    </div>

                    <h3 style={{ margin: "0 0 8px", fontSize: "18px" }}>
                      {announcement.title}
                    </h3>

                    <p
                      style={{
                        color: "#64748b",
                        fontSize: "13px",
                        lineHeight: 1.6,
                        margin: 0,
                      }}
                    >
                      {announcement.description?.slice(0, 160)}
                      {announcement.description?.length > 160 ? "..." : ""}
                    </p>

                    <p
                      style={{
                        color: "#94a3b8",
                        fontSize: "12px",
                        marginBottom: 0,
                      }}
                    >
                      Published: {formatDate(announcement.publicationDate)}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      onClick={() => setSelectedAnnouncement(announcement)}
                      style={{
                        ...buttonStyle,
                        background: "#e0f2fe",
                        color: "#0369a1",
                      }}
                    >
                      Read More
                    </button>

                    {!isRead && (
                      <button
                        disabled={isMarking}
                        onClick={() => markAsRead(announcement)}
                        style={{
                          ...buttonStyle,
                          background: "#2563eb",
                          color: "#ffffff",
                          opacity: isMarking ? 0.6 : 1,
                        }}
                      >
                        {isMarking ? "Saving..." : "Mark as Read"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL ANNOUNCEMENT MODAL */}

      {selectedAnnouncement && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.6)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "25px",
              width: "100%",
              maxWidth: "650px",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <h2 style={{ marginTop: 0 }}>
                {selectedAnnouncement.title}
              </h2>

              <button
                onClick={() => setSelectedAnnouncement(null)}
                style={{
                  ...buttonStyle,
                  background: "#f1f5f9",
                  color: "#334155",
                  height: "35px",
                }}
              >
                ✕
              </button>
            </div>

            <p
              style={{
                color: priorityColor(selectedAnnouncement.priority),
                fontWeight: "700",
              }}
            >
              {selectedAnnouncement.priority || "Normal"} •{" "}
              {selectedAnnouncement.category}
            </p>

            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}>
              {selectedAnnouncement.description}
            </p>

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              Publication Date: {formatDate(selectedAnnouncement.publicationDate)}
            </p>

            {selectedAnnouncement.expiryDate && (
              <p style={{ color: "#64748b", fontSize: "13px" }}>
                Expiry Date: {formatDate(selectedAnnouncement.expiryDate)}
              </p>
            )}

            {!readIds.includes(selectedAnnouncement.id) && (
              <button
                disabled={markingId === selectedAnnouncement.id}
                onClick={() => markAsRead(selectedAnnouncement)}
                style={{
                  ...buttonStyle,
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "11px 17px",
                  marginTop: "10px",
                  opacity: markingId === selectedAnnouncement.id ? 0.6 : 1,
                }}
              >
                {markingId === selectedAnnouncement.id
                  ? "Saving..."
                  : "Mark as Read"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
