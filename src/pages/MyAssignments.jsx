
import { useEffect, useState, useCallback } from "react";

import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

// GET TODAY'S DATE
function getToday() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// FORMAT DATE
function formatDate(date) {
  if (!date) return "Not specified";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyAssignments({ uid, email }) {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [studentName, setStudentName] = useState(email || "Student");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [answer, setAnswer] = useState("");
  const [resourceLinks, setResourceLinks] = useState("");

  // ==========================================
  // LOAD ALL STUDENT DATA
  // ==========================================

  const loadData = useCallback(async () => {
    if (!uid) {
      setLoading(false);
      return;
    }

    let currentStep = "Starting";

    try {
      setLoading(true);

      console.log("--------------------------------");
      console.log("CABINORY MY ASSIGNMENTS DIAGNOSTICS");
      console.log("Student UID:", uid);
      console.log("Firebase project:", db.app.options.projectId);
      console.log("--------------------------------");

      // STEP 1: LOAD PUBLISHED ASSIGNMENTS
      currentStep = "Reading published assignments";

      console.log("STEP 1: Loading assigned published assignments...");

      const assignmentQuery = query(
        collection(db, "assignments"),
        where("status", "==", "Published"),
        where("assignedStudentIds", "array-contains", uid)
      );
      console.log("QUERY UID:", uid);
      console.log("QUERY FILTERS:", "Published + assignedStudentIds");
      console.log("QUERY DATABASE:", db.app.options.projectId);
      const directTest = await getDoc(
      doc(db, "assignments", "kgZl7SUIqP3x707XzPU7")
      );

        console.log(
            "DIRECT ASSIGNMENT READ:",
             directTest.exists() ? "SUCCESS" : "DOCUMENT NOT FOUND"
              );
      const assignmentSnapshot = await getDocs(assignmentQuery);

      const assignmentList = assignmentSnapshot.docs
        .map((item) => ({
          id: item.id,
          ...item.data(),
        }))
        .sort((a, b) =>
          (b.assignmentDate || "").localeCompare(
            a.assignmentDate || ""
          )
        );

      setAssignments(assignmentList);

      console.log(
        "STEP 1 PASSED: Published assignments:",
        assignmentList.length
      );

      // STEP 2: LOAD STUDENT SUBMISSIONS
      currentStep = "Reading assignment submissions";

      console.log("STEP 2: Loading student submissions...");

      const submissionQuery = query(
        collection(db, "assignmentSubmissions"),
        where("studentId", "==", uid)
      );

      const submissionSnapshot = await getDocs(submissionQuery);

      const submissionList = submissionSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setSubmissions(submissionList);

      console.log(
        "STEP 2 PASSED: Student submissions:",
        submissionList.length
      );

      // STEP 3: LOAD STUDENT PROFILE
      currentStep = "Reading student profile";

      console.log("STEP 3: Loading student profile...");

      const profileRef = doc(db, "users", uid);
      const profileSnapshot = await getDoc(profileRef);

      if (profileSnapshot.exists()) {
        const profile = profileSnapshot.data();

        setStudentName(profile.name || email || "Student");
      } else {
        setStudentName(email || "Student");
      }

      console.log("STEP 3 PASSED: Student profile loaded.");

      console.log("--------------------------------");
      console.log("MY ASSIGNMENTS LOADED SUCCESSFULLY");
      console.log("Published assignments:", assignmentList.length);
      console.log("Student submissions:", submissionList.length);
      console.log("--------------------------------");

    } catch (error) {
      console.error("--------------------------------");
      console.error("MY ASSIGNMENTS FAILED");
      console.error("Failed at:", currentStep);
      console.error("Error code:", error.code);
      console.error("Error message:", error.message);
      console.error("Full error:", error);
      console.error("--------------------------------");

      alert(
        "Unable to load student data.\n\n" +
        "Failed at: " +
        currentStep +
        "\n\nError: " +
        (error.message || "Unknown error") +
        "\n\nError code: " +
        (error.code || "Not available")
      );

    } finally {
      setLoading(false);
    }
  }, [uid, email]);

  // LOAD DATA WHEN STUDENT UID IS AVAILABLE

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==========================================
  // FIND EXISTING SUBMISSION
  // ==========================================

  function getSubmission(assignmentId) {
    return submissions.find(
      (item) => item.assignmentId === assignmentId
    );
  }

  // ==========================================
  // GET ASSIGNMENT STATUS
  // ==========================================

  function getAssignmentStatus(assignment) {
    const submission = getSubmission(assignment.id);

    if (submission) {
      return submission.status || "Submitted";
    }

    if (assignment.deadline && assignment.deadline < getToday()) {
      return "Overdue";
    }

    return "Pending";
  }

  // ==========================================
  // OPEN SUBMISSION FORM
  // ==========================================

  function openSubmissionForm(assignment) {
    const submission = getSubmission(assignment.id);

    setSelectedAssignment(assignment);
    setAnswer(submission?.answer || "");

    setResourceLinks(
      Array.isArray(submission?.resourceLinks)
        ? submission.resourceLinks.join("\n")
        : ""
    );
  }

  // ==========================================
  // SUBMIT OR UPDATE ASSIGNMENT
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!selectedAssignment || !uid) return;

    if (!answer.trim() && !resourceLinks.trim()) {
      alert("Please enter your answer or provide a resource link.");
      return;
    }

    // CHECK DEADLINE
    const deadline = selectedAssignment.deadline;

    if (deadline && deadline < getToday()) {
      alert(
        "The submission deadline for this assignment has passed."
      );
      return;
    }

    // PROCESS RESOURCE LINKS
    const links = resourceLinks
      .split("\n")
      .map((link) => link.trim())
      .filter(Boolean);

    // VALIDATE LINKS
    for (const link of links) {
      try {
        const parsedLink = new URL(link);

        if (!["http:", "https:"].includes(parsedLink.protocol)) {
          throw new Error("Invalid URL");
        }
      } catch {
        alert(`Please enter a valid URL:\n${link}`);
        return;
      }
    }

    const existingSubmission = getSubmission(selectedAssignment.id);

    if (existingSubmission?.status === "Evaluated") {
      alert("This assignment has already been evaluated.");
      return;
    }

    try {
      setSaving(true);

      // ONLY UPDATE FIELDS ALLOWED BY FIRESTORE RULES
      const submissionData = {
        answer: answer.trim(),
        resourceLinks: links,
        submittedAt: serverTimestamp(),
      };

      if (existingSubmission) {
        // UPDATE EXISTING SUBMISSION

        await updateDoc(
          doc(db, "assignmentSubmissions", existingSubmission.id),
          submissionData
        );

        alert("Assignment resubmitted successfully!");

      } else {
        // CREATE NEW SUBMISSION

        await addDoc(collection(db, "assignmentSubmissions"), {
          assignmentId: selectedAssignment.id,
          studentId: uid,
          studentName: studentName || email || "Student",

          ...submissionData,

          status: "Submitted",
          marks: null,
          feedback: "",
          createdAt: serverTimestamp(),
        });

        alert("Assignment submitted successfully!");
      }

      setSelectedAssignment(null);
      setAnswer("");
      setResourceLinks("");

      await loadData();

    } catch (error) {
      console.error("Assignment submission failed:", error);
      console.error("Firebase error code:", error.code);
      console.error("Firebase error message:", error.message);

      alert(
        "Unable to submit assignment.\n\n" +
        (error.message || "Unknown error") +
        "\n\nError code: " +
        (error.code || "Not available")
      );

    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredAssignments = assignments.filter((assignment) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      assignment.title?.toLowerCase().includes(searchText) ||
      assignment.topic?.toLowerCase().includes(searchText) ||
      assignment.labName?.toLowerCase().includes(searchText);

    const status = getAssignmentStatus(assignment);

    const matchesStatus =
      statusFilter === "All" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const pendingCount = assignments.filter(
    (item) => getAssignmentStatus(item) === "Pending"
  ).length;

  const submittedCount = assignments.filter((item) => {
    const status = getAssignmentStatus(item);

    return (
      status === "Submitted" ||
      status === "Under Review" ||
      status === "Evaluated"
    );
  }).length;

  const overdueCount = assignments.filter(
    (item) => getAssignmentStatus(item) === "Overdue"
  ).length;

  // ==========================================
  // UID CHECK
  // ==========================================

  if (!uid) {
    return (
      <div style={styles.message}>
        Student account information is missing. Please log in again.
      </div>
    );
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div style={styles.message}>
        Loading your assignments...
      </div>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div style={styles.container}>

      {/* PAGE HEADING */}

      <div style={styles.heading}>
        <div>
          <h2 style={styles.title}>My Assignments</h2>

          <p style={styles.subtitle}>
            View your assignments, submit your work and track your results.
          </p>
        </div>

        <button
          type="button"
          style={styles.refreshButton}
          onClick={loadData}
        >
          ↻ Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div style={styles.statsGrid}>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>📝</span>

          <div>
            <p style={styles.statLabel}>Total Assignments</p>
            <h2 style={styles.statNumber}>{assignments.length}</h2>
          </div>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>⏳</span>

          <div>
            <p style={styles.statLabel}>Pending</p>
            <h2 style={styles.statNumber}>{pendingCount}</h2>
          </div>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>✅</span>

          <div>
            <p style={styles.statLabel}>Submitted</p>
            <h2 style={styles.statNumber}>{submittedCount}</h2>
          </div>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>⚠️</span>

          <div>
            <p style={styles.statLabel}>Overdue</p>
            <h2 style={styles.statNumber}>{overdueCount}</h2>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <div style={styles.toolbar}>

        <input
          style={styles.searchInput}
          type="text"
          placeholder="Search assignments..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          style={styles.filterSelect}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Evaluated">Evaluated</option>
          <option value="Overdue">Overdue</option>
        </select>

      </div>

      {/* ASSIGNMENT LIST */}

      {filteredAssignments.length === 0 ? (

        <div style={styles.emptyState}>
          <div style={{ fontSize: "45px" }}>📚</div>

          <h3>No Assignments Found</h3>

          <p>
            {assignments.length === 0
              ? "You currently have no published assignments assigned to your account."
              : "Try changing your search or status filter."}
          </p>
        </div>

      ) : (

        <div style={styles.assignmentGrid}>

          {filteredAssignments.map((assignment) => {
            const submission = getSubmission(assignment.id);
            const status = getAssignmentStatus(assignment);

            return (
              <div key={assignment.id} style={styles.assignmentCard}>

                <div style={styles.cardTop}>

                  <span style={styles.topicBadge}>
                    {assignment.topic || "General"}
                  </span>

                  <span
                    style={{
                      ...styles.statusBadge,
                      ...(status === "Submitted"
                        ? styles.submittedBadge
                        : status === "Evaluated"
                        ? styles.evaluatedBadge
                        : status === "Overdue"
                        ? styles.overdueBadge
                        : status === "Under Review"
                        ? styles.reviewBadge
                        : styles.pendingBadge),
                    }}
                  >
                    {status}
                  </span>

                </div>

                <h3 style={styles.assignmentTitle}>
                  {assignment.title}
                </h3>

                <p style={styles.description}>
                  {assignment.description || "No description provided."}
                </p>

                <div style={styles.details}>

                  <p>
                    <strong>🏢 Laboratory:</strong>{" "}
                    {assignment.labName || "Not specified"}
                  </p>

                  <p>
                    <strong>📅 Assigned:</strong>{" "}
                    {formatDate(assignment.assignmentDate)}
                  </p>

                  <p>
                    <strong>⏰ Deadline:</strong>{" "}
                    {formatDate(assignment.deadline)}
                  </p>

                  <p>
                    <strong>🏆 Maximum Marks:</strong>{" "}
                    {assignment.maxMarks ?? "Not specified"}
                  </p>

                </div>

                {submission && (
                  <div style={styles.submissionInfo}>

                    {submission.marks !== null &&
                    submission.marks !== undefined ? (

                      <p>
                        <strong>Your Marks:</strong>{" "}
                        {submission.marks} / {assignment.maxMarks}
                      </p>

                    ) : (

                      <p>
                        Your submission is awaiting evaluation.
                      </p>

                    )}

                    {submission.feedback && (
                      <p>
                        <strong>Teacher Feedback:</strong>{" "}
                        {submission.feedback}
                      </p>
                    )}

                  </div>
                )}

                <button
                  type="button"
                  style={{
                    ...styles.submitButton,
                    ...(status === "Evaluated" || status === "Overdue"
                      ? styles.disabledButton
                      : {}),
                  }}
                  disabled={status === "Evaluated" || status === "Overdue"}
                  onClick={() => openSubmissionForm(assignment)}
                >
                  {submission
                    ? status === "Evaluated"
                      ? "Assignment Evaluated"
                      : status === "Overdue"
                      ? "Deadline Passed"
                      : "View / Edit Submission"
                    : status === "Overdue"
                    ? "Deadline Passed"
                    : "Submit Assignment"}
                </button>

              </div>
            );
          })}

        </div>
      )}

      {/* SUBMISSION MODAL */}

      {selectedAssignment && (
        <div style={styles.modalOverlay}>

          <div style={styles.modal}>

            <div style={styles.modalHeader}>

              <div>
                <h2 style={styles.modalTitle}>
                  Submit Assignment
                </h2>

                <p style={styles.subtitle}>
                  {selectedAssignment.title}
                </p>
              </div>

              <button
                type="button"
                style={styles.closeButton}
                onClick={() => setSelectedAssignment(null)}
              >
                ✕
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <label style={styles.label}>
                Assignment Instructions
              </label>

              <div style={styles.instructions}>
                {selectedAssignment.instructions ||
                  "No additional instructions provided."}
              </div>

              <label style={styles.label}>
                Your Answer / Explanation
              </label>

              <textarea
                style={styles.textarea}
                rows="7"
                placeholder="Write your assignment answer here..."
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
              />

              <label style={styles.label}>
                Project Links (Optional)
              </label>

              <textarea
                style={styles.textarea}
                rows="3"
                placeholder={"Enter one link per line:\nhttps://github.com/username/project"}
                value={resourceLinks}
                onChange={(event) => setResourceLinks(event.target.value)}
              />

              <p style={styles.helpText}>
                You can provide GitHub, Google Drive or other HTTPS links.
                Make sure your shared links are accessible to your teacher.
              </p>

              <div style={styles.modalActions}>

                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={() => setSelectedAssignment(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.submitButton}
                  disabled={saving}
                >
                  {saving ? "Submitting..." : "Submit Assignment"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

// ==========================================
// PAGE STYLES
// ==========================================

const styles = {
  container: {
    width: "100%",
    color: "#1e293b",
  },

  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px",
  },

  title: {
    margin: 0,
    fontSize: "25px",
    fontWeight: "700",
  },

  subtitle: {
    color: "#64748b",
    marginTop: "7px",
    fontSize: "14px",
  },

  refreshButton: {
    padding: "10px 16px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "15px",
    marginBottom: "25px",
  },

  statCard: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "18px",
  },

  statIcon: {
    fontSize: "28px",
  },

  statLabel: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0,
  },

  statNumber: {
    margin: "5px 0 0",
    fontSize: "24px",
  },

  toolbar: {
    display: "flex",
    gap: "12px",
    marginBottom: "22px",
    flexWrap: "wrap",
  },

  searchInput: {
    flex: 1,
    minWidth: "200px",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#ffffff",
    color: "#1e293b",
  },

  filterSelect: {
    minWidth: "160px",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#ffffff",
    color: "#1e293b",
  },

  assignmentGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "18px",
  },

  assignmentCard: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },

  topicBadge: {
    background: "#eff6ff",
    color: "#1d4ed8",
    padding: "5px 10px",
    borderRadius: "20px",
    fontSize: "12px",
  },

  statusBadge: {
    padding: "5px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  pendingBadge: {
    background: "#fef3c7",
    color: "#92400e",
  },

  submittedBadge: {
    background: "#dcfce7",
    color: "#166534",
  },

  evaluatedBadge: {
    background: "#dbeafe",
    color: "#1e40af",
  },

  overdueBadge: {
    background: "#fee2e2",
    color: "#991b1b",
  },

  reviewBadge: {
    background: "#f3e8ff",
    color: "#6b21a8",
  },

  assignmentTitle: {
    fontSize: "18px",
    margin: "3px 0",
  },

  description: {
    color: "#64748b",
    fontSize: "14px",
    lineHeight: "1.6",
    margin: 0,
  },

  details: {
    background: "#f8fafc",
    padding: "12px",
    borderRadius: "8px",
    fontSize: "13px",
    lineHeight: "1.5",
  },

  submissionInfo: {
    background: "#f0fdf4",
    borderRadius: "8px",
    padding: "10px",
    fontSize: "13px",
    color: "#166534",
  },

  submitButton: {
    width: "100%",
    padding: "12px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "auto",
  },

  disabledButton: {
    background: "#94a3b8",
    cursor: "not-allowed",
  },

  emptyState: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "55px 20px",
    textAlign: "center",
    color: "#64748b",
  },

  message: {
    padding: "30px",
    textAlign: "center",
    color: "#64748b",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "15px",
    zIndex: 1000,
    overflowY: "auto",
  },

  modal: {
    background: "#ffffff",
    width: "100%",
    maxWidth: "650px",
    maxHeight: "90vh",
    overflowY: "auto",
    padding: "25px",
    borderRadius: "14px",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "20px",
  },

  modalTitle: {
    margin: 0,
    fontSize: "22px",
  },

  closeButton: {
    border: "none",
    background: "#f1f5f9",
    borderRadius: "7px",
    padding: "8px 12px",
    cursor: "pointer",
    color: "#334155",
  },

  label: {
    display: "block",
    fontWeight: "600",
    fontSize: "14px",
    marginTop: "18px",
    marginBottom: "8px",
  },

  instructions: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "13px",
    borderRadius: "8px",
    fontSize: "14px",
    whiteSpace: "pre-wrap",
    lineHeight: "1.6",
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    resize: "vertical",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#1e293b",
  },

  helpText: {
    fontSize: "12px",
    color: "#64748b",
    lineHeight: "1.5",
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "22px",
    flexWrap: "wrap",
  },

  cancelButton: {
    padding: "12px 18px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
  },
};
