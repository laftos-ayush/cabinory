
import { useEffect, useRef, useState } from "react";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { auth, db } from "../firebase/config";

// ==========================================
// COLORS
// ==========================================

const colors = {
  blue: "#2563eb",
  dark: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  background: "#f8fafc",
  green: "#15803d",
  red: "#b91c1c",
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getStartedAt(attempt) {
  if (attempt?.startedAt?.toMillis) {
    return attempt.startedAt.toMillis();
  }

  if (attempt?.startedAt?.seconds) {
    return attempt.startedAt.seconds * 1000;
  }

  return Date.now();
}

function getDeadline(attempt, test) {
  const startedAt = getStartedAt(attempt);

  const durationDeadline =
    startedAt +
    Number(attempt.durationMinutes || test?.duration || 30) *
      60000;

  const testDeadline = test?.endDateTime
    ? new Date(test.endDateTime).getTime()
    : durationDeadline;

  return Math.min(durationDeadline, testDeadline);
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(
    0,
    Math.floor(milliseconds / 1000)
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function MyLabTests({ uid }) {
  // ==========================================
  // USE AUTHENTICATED FIREBASE UID
  // ==========================================

  const authenticatedUid = auth.currentUser?.uid || "";

  const studentUid = authenticatedUid || uid || "";

  // ==========================================
  // DEBUG UID INFORMATION
  // ==========================================

  console.log(
    "AUTHENTICATED FIREBASE UID:",
    authenticatedUid || "NOT AVAILABLE"
  );

  console.log(
    "STUDENT DASHBOARD UID:",
    uid || "NOT AVAILABLE"
  );

  console.log(
    "UID USED BY LAB TESTS:",
    studentUid || "NOT AVAILABLE"
  );

  if (
    authenticatedUid &&
    uid &&
    authenticatedUid !== uid
  ) {
    console.error(
      "UID MISMATCH: The authenticated Firebase UID and dashboard UID are different."
    );
  }

  // ==========================================
  // STATES
  // ==========================================

  const [tests, setTests] = useState([]);
  const [attempts, setAttempts] = useState([]);

  const [studentName, setStudentName] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedTest, setSelectedTest] = useState(null);
  const [activeAttempt, setActiveAttempt] = useState(null);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [remainingTime, setRemainingTime] = useState(0);

  const [savingAnswer, setSavingAnswer] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [saveMessage, setSaveMessage] = useState("");

  const answersRef = useRef({});
  const saveTimerRef = useRef(null);
  const submittingRef = useRef(false);

  // ==========================================
  // LOAD STUDENT DATA
  // ==========================================

  useEffect(() => {
    console.log("LAB TEST PAGE: Initializing...");

    if (!studentUid) {
      setError(
        "Student account could not be identified. Please log in again."
      );

      setLoading(false);
      return;
    }

    console.log(
      "LAB TEST PAGE: Using Firebase UID:",
      studentUid
    );

    loadStudentTests();

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [studentUid]);

  // ==========================================
  // LOAD TESTS, ATTEMPTS AND PROFILE
  // ==========================================

  async function loadStudentTests() {
    setLoading(true);
    setError("");

    let loadedTests = [];
    let loadedAttempts = [];

    if (!studentUid) {
      setError("Student UID is missing.");
      setLoading(false);
      return;
    }

    try {
      // ======================================
      // STEP 1: LOAD PUBLISHED LAB TESTS
      // ======================================

      console.log(
        "LAB TEST DIAGNOSTIC: Checking labTests..."
      );

      try {
        console.log(
          "LAB TEST QUERY UID:",
          studentUid
        );

        const testsQuery = query(
          collection(db, "labTests"),
          where("status", "==", "Published"),
          where(
            "assignedStudentIds",
            "array-contains",
            studentUid
          )
        );

        const testSnapshot = await getDocs(testsQuery);

        loadedTests = testSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        console.log(
          "LAB TESTS: SUCCESS",
          loadedTests.length
        );

        console.log(
          "LAB TEST DOCUMENTS:",
          loadedTests
        );
      } catch (err) {
        console.error("LAB TESTS FAILED:", err);

        throw new Error(
          "LAB TESTS COLLECTION: " + err.message
        );
      }

      // ======================================
      // STEP 2: LOAD STUDENT TEST ATTEMPTS
      // ======================================

      console.log(
        "LAB TEST DIAGNOSTIC: Checking labTestAttempts..."
      );

      try {
        const attemptsQuery = query(
          collection(db, "labTestAttempts"),
          where("studentId", "==", studentUid)
        );

        const attemptSnapshot = await getDocs(
          attemptsQuery
        );

        loadedAttempts = attemptSnapshot.docs.map(
          (item) => ({
            id: item.id,
            ...item.data(),
          })
        );

        console.log(
          "LAB TEST ATTEMPTS: SUCCESS",
          loadedAttempts.length
        );
      } catch (err) {
        console.error(
          "LAB TEST ATTEMPTS FAILED:",
          err
        );

        throw new Error(
          "LAB TEST ATTEMPTS COLLECTION: " +
            err.message
        );
      }

      // ======================================
      // STEP 3: LOAD STUDENT PROFILE
      // ======================================

      console.log(
        "LAB TEST DIAGNOSTIC: Checking student profile..."
      );

      try {
        const studentSnapshot = await getDoc(
          doc(db, "users", studentUid)
        );

        if (studentSnapshot.exists()) {
          const profile = studentSnapshot.data();

          console.log(
            "STUDENT PROFILE DATA:",
            {
              role: profile.role,
              status: profile.status,
            }
          );

          setStudentName(
            profile.name ||
              profile.fullName ||
              profile.studentName ||
              profile.email ||
              ""
          );
        } else {
          console.warn(
            "STUDENT PROFILE: Document does not exist."
          );
        }

        console.log("STUDENT PROFILE: SUCCESS");
      } catch (err) {
        console.error(
          "STUDENT PROFILE FAILED:",
          err
        );

        throw new Error(
          "STUDENT PROFILE: " + err.message
        );
      }

      // ======================================
      // UPDATE PAGE DATA
      // ======================================

      setTests(loadedTests);
      setAttempts(loadedAttempts);

      // ======================================
      // FIND UNFINISHED ATTEMPT
      // ======================================

      const unfinished = loadedAttempts
        .filter(
          (attempt) =>
            attempt.status === "In Progress"
        )
        .sort(
          (a, b) =>
            getStartedAt(b) - getStartedAt(a)
        );

      if (unfinished.length > 0) {
        const existingAttempt = unfinished[0];

        const matchingTest = loadedTests.find(
          (test) =>
            test.id === existingAttempt.testId
        );

        if (matchingTest) {
          setActiveAttempt(existingAttempt);
          setSelectedTest(matchingTest);

          answersRef.current =
            existingAttempt.answers || {};
        }
      }

      console.log(
        "LAB TEST DIAGNOSTIC: ALL CHECKS PASSED"
      );
    } catch (err) {
      console.error(
        "LAB TEST FINAL ERROR:",
        err
      );

      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // TEST HELPERS
  // ==========================================

  function getAttemptsForTest(testId) {
    return attempts.filter(
      (attempt) => attempt.testId === testId
    );
  }

  function isWithinSchedule(test) {
    const now = Date.now();

    const start = new Date(
      test.startDateTime
    ).getTime();

    const end = new Date(
      test.endDateTime
    ).getTime();

    return (
      !Number.isNaN(start) &&
      !Number.isNaN(end) &&
      now >= start &&
      now <= end
    );
  }

  function getTestAvailability(test) {
    const now = Date.now();

    const start = new Date(
      test.startDateTime
    ).getTime();

    const end = new Date(
      test.endDateTime
    ).getTime();

    if (
      Number.isNaN(start) ||
      Number.isNaN(end)
    ) {
      return "Schedule unavailable";
    }

    if (now < start) return "Upcoming";

    if (now > end) return "Closed";

    return "Available";
  }

  function hasAttemptsRemaining(test) {
    const max = test.maxAttempts;

    if (max === "Unlimited") {
      return true;
    }

    const used = getAttemptsForTest(test.id).length;

    return used < Number(max || 1);
  }

  // ==========================================
  // START TEST
  // ==========================================

  async function startTest(test) {
    if (!studentUid) {
      alert("Student account could not be identified.");
      return;
    }

    if (!isWithinSchedule(test)) {
      alert(
        "This test is not currently within its scheduled time."
      );

      return;
    }

    if (!hasAttemptsRemaining(test)) {
      alert(
        "You have used all allowed attempts for this test."
      );

      return;
    }

    if (
      activeAttempt?.status === "In Progress"
    ) {
      alert(
        "Please finish your current test before starting another one."
      );

      return;
    }

    const confirmed = window.confirm(
      `Start "${test.title}" now?\n\nThe countdown begins immediately.`
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);

      const existingAttempts =
        getAttemptsForTest(test.id);

      const attemptNumber =
        existingAttempts.length + 1;

      console.log(
        "START TEST: Creating attempt for UID:",
        studentUid
      );

      const attemptRef = await addDoc(
        collection(db, "labTestAttempts"),
        {
          testId: test.id,
          testTitle: test.title,

          studentId: studentUid,
          studentName: studentName || "",

          attemptNumber,

          durationMinutes: Number(
            test.duration || 30
          ),

          answers: {},
          status: "In Progress",

          startedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      const savedAttempt = await getDoc(
        attemptRef
      );

      if (!savedAttempt.exists()) {
        throw new Error(
          "The new attempt could not be retrieved."
        );
      }

      const newAttempt = {
        id: attemptRef.id,
        ...savedAttempt.data(),
      };

      answersRef.current = {};

      setActiveAttempt(newAttempt);
      setSelectedTest(test);

      setCurrentQuestion(0);

      setAttempts((prev) => [
        ...prev,
        newAttempt,
      ]);

      setSaveMessage("Test started.");
    } catch (err) {
      console.error(
        "START TEST FAILED:",
        err
      );

      alert(
        "Could not start the test: " +
          err.message
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // SAVE ANSWERS
  // ==========================================

  function saveAnswer(questionId, value) {
    if (
      !activeAttempt ||
      activeAttempt.status !== "In Progress"
    ) {
      return;
    }

    const newAnswers = {
      ...answersRef.current,
      [questionId]: value,
    };

    answersRef.current = newAnswers;

    setActiveAttempt((prev) => ({
      ...prev,
      answers: newAnswers,
    }));

    setSaveMessage("Saving answer...");

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    const attemptId = activeAttempt.id;

    saveTimerRef.current = setTimeout(
      async () => {
        try {
          setSavingAnswer(true);

          await updateDoc(
            doc(
              db,
              "labTestAttempts",
              attemptId
            ),
            {
              answers: newAnswers,
              updatedAt: serverTimestamp(),
            }
          );

          setSaveMessage("Answers saved.");
        } catch (err) {
          console.error(
            "ANSWER SAVE FAILED:",
            err
          );

          setSaveMessage(
            "Could not save answer. Please check your connection."
          );
        } finally {
          setSavingAnswer(false);
        }
      },
      500
    );
  }

  // ==========================================
  // SUBMIT TEST
  // ==========================================

  async function finishTest(automatic = false) {
    if (
      !activeAttempt ||
      activeAttempt.status !== "In Progress"
    ) {
      return;
    }

    if (submittingRef.current) return;

    if (!automatic) {
      const confirmed = window.confirm(
        "Are you sure you want to submit your test? You cannot change your answers after submission."
      );

      if (!confirmed) return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    try {
      await updateDoc(
        doc(
          db,
          "labTestAttempts",
          activeAttempt.id
        ),
        {
          answers: answersRef.current,
          status: "Submitted",
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      const updatedAttempt = {
        ...activeAttempt,
        answers: answersRef.current,
        status: "Submitted",
      };

      setActiveAttempt(updatedAttempt);

      setAttempts((prev) =>
        prev.map((attempt) =>
          attempt.id === updatedAttempt.id
            ? updatedAttempt
            : attempt
        )
      );

      setSaveMessage(
        automatic
          ? "Time expired. Your test was submitted automatically."
          : "Your test was submitted successfully."
      );
    } catch (err) {
      console.error(
        "SUBMIT TEST FAILED:",
        err
      );

      alert(
        "Test submission failed: " +
          err.message
      );

      submittingRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // COUNTDOWN TIMER
  // ==========================================

  useEffect(() => {
    if (
      !activeAttempt ||
      !selectedTest ||
      activeAttempt.status !== "In Progress"
    ) {
      setRemainingTime(0);
      return;
    }

    const updateCountdown = () => {
      const deadline = getDeadline(
        activeAttempt,
        selectedTest
      );

      const remaining = Math.max(
        0,
        deadline - Date.now()
      );

      setRemainingTime(remaining);

      if (remaining <= 0) {
        finishTest(true);
      }
    };

    updateCountdown();

    const interval = setInterval(
      updateCountdown,
      1000
    );

    return () => clearInterval(interval);
  }, [
    activeAttempt?.id,
    activeAttempt?.status,
    selectedTest?.id,
  ]);

  // ==========================================
  // MULTIPLE SELECT
  // ==========================================

  function toggleMultipleSelect(
    questionId,
    option
  ) {
    const current =
      answersRef.current[questionId] || [];

    const updated = current.includes(option)
      ? current.filter(
          (item) => item !== option
        )
      : [...current, option];

    saveAnswer(questionId, updated);
  }

  // ==========================================
  // CLOSE COMPLETED ATTEMPT
  // ==========================================

  function closeAttempt() {
    if (
      activeAttempt?.status === "In Progress"
    ) {
      alert(
        "You must submit your active test before leaving it."
      );

      return;
    }

    setActiveAttempt(null);
    setSelectedTest(null);

    setCurrentQuestion(0);

    answersRef.current = {};
    submittingRef.current = false;

    loadStudentTests();
  }

  // ==========================================
  // QUESTION DATA
  // ==========================================

  const questionList =
    selectedTest?.questions || [];

  const question =
    questionList[currentQuestion];

  const answeredCount = questionList.filter(
    (item) => {
      const answer =
        activeAttempt?.answers?.[item.id];

      if (Array.isArray(answer)) {
        return answer.length > 0;
      }

      return (
        answer !== undefined &&
        answer !== null &&
        String(answer).trim() !== ""
      );
    }
  ).length;

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          Loading your lab tests...
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error) {
    return (
      <div style={pageStyle}>
        <div
          style={{
            ...cardStyle,
            color: colors.red,
          }}
        >
          <h3>My Lab Tests</h3>

          <p>{error}</p>

          <button
            style={primaryButton}
            onClick={loadStudentTests}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // ACTIVE TEST SCREEN
  // ==========================================

  if (activeAttempt && selectedTest) {
    if (
      activeAttempt.status === "Submitted"
    ) {
      return (
        <div style={pageStyle}>
          <div style={cardStyle}>
            <h2>Test Submitted</h2>

            <p>
              <strong>
                {selectedTest.title}
              </strong>
            </p>

            <p style={{ color: colors.green }}>
              {saveMessage ||
                "Your answers have been submitted."}
            </p>

            <p>
              Your submission is waiting for
              evaluation. Results will appear here
              after your administrator releases them.
            </p>

            {activeAttempt.resultReleased && (
              <div
                style={{
                  padding: "16px",
                  background: "#f0fdf4",
                  borderRadius: "9px",
                  marginBottom: "16px",
                }}
              >
                <h3>Test Result</h3>

                <p>
                  Marks:{" "}
                  <strong>
                    {activeAttempt.marks ??
                      "Not available"}
                  </strong>
                  {" / "}
                  {selectedTest.totalMarks}
                </p>

                <p>
                  Result:{" "}
                  <strong>
                    {activeAttempt.resultStatus ||
                      "Evaluated"}
                  </strong>
                </p>

                {activeAttempt.feedback && (
                  <p>
                    Feedback:{" "}
                    {activeAttempt.feedback}
                  </p>
                )}
              </div>
            )}

            <button
              style={primaryButton}
              onClick={closeAttempt}
            >
              Back to My Tests
            </button>
          </div>
        </div>
      );
    }

    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2
                style={{ marginBottom: "5px" }}
              >
                {selectedTest.title}
              </h2>

              <p
                style={{
                  margin: 0,
                  color: colors.muted,
                }}
              >
                Question {currentQuestion + 1} of{" "}
                {questionList.length}
              </p>
            </div>

            <div
              style={{
                background:
                  remainingTime <= 60000
                    ? "#fee2e2"
                    : "#dbeafe",

                color:
                  remainingTime <= 60000
                    ? colors.red
                    : "#1d4ed8",

                padding: "12px 16px",
                borderRadius: "9px",
                fontWeight: 700,
                fontSize: "20px",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              ⏱ {formatTime(remainingTime)}
            </div>
          </div>

          <div
            style={{
              marginTop: "14px",
              color: colors.muted,
              fontSize: "13px",
            }}
          >
            Answered: {answeredCount} /{" "}
            {questionList.length}
            {" · "}
            {savingAnswer
              ? "Saving..."
              : saveMessage}
          </div>
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>
            Question {currentQuestion + 1}
          </h3>

          <p
            style={{
              fontSize: "16px",
              lineHeight: 1.6,
            }}
          >
            {question?.text}
          </p>

          <p
            style={{
              color: colors.muted,
              fontSize: "13px",
            }}
          >
            {question?.marks} mark(s) ·{" "}
            {question?.type}
          </p>

          {question?.imageUrl && (
            <img
              src={question.imageUrl}
              alt="Question"
              style={{
                maxWidth: "100%",
                maxHeight: "300px",
                objectFit: "contain",
                borderRadius: "8px",
                marginBottom: "15px",
              }}
            />
          )}

          {/* MULTIPLE CHOICE */}

          {question?.type === "Multiple Choice" && (
            <div
              style={{
                display: "grid",
                gap: "10px",
              }}
            >
              {(question.options || []).map(
                (option, index) => (
                  <label
                    key={index}
                    style={optionStyle}
                  >
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      checked={
                        activeAttempt.answers?.[
                          question.id
                        ] === option
                      }
                      onChange={() =>
                        saveAnswer(
                          question.id,
                          option
                        )
                      }
                    />

                    <span>{option}</span>
                  </label>
                )
              )}
            </div>
          )}

          {/* TRUE OR FALSE */}

          {question?.type === "True/False" && (
            <div
              style={{
                display: "grid",
                gap: "10px",
              }}
            >
              {["True", "False"].map(
                (option) => (
                  <label
                    key={option}
                    style={optionStyle}
                  >
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      checked={
                        activeAttempt.answers?.[
                          question.id
                        ] === option
                      }
                      onChange={() =>
                        saveAnswer(
                          question.id,
                          option
                        )
                      }
                    />

                    <span>{option}</span>
                  </label>
                )
              )}
            </div>
          )}

          {/* MULTIPLE SELECT */}

          {question?.type === "Multiple Select" && (
            <div
              style={{
                display: "grid",
                gap: "10px",
              }}
            >
              {(question.options || []).map(
                (option, index) => (
                  <label
                    key={index}
                    style={optionStyle}
                  >
                    <input
                      type="checkbox"
                      checked={(
                        activeAttempt.answers?.[
                          question.id
                        ] || []
                      ).includes(option)}
                      onChange={() =>
                        toggleMultipleSelect(
                          question.id,
                          option
                        )
                      }
                    />

                    <span>{option}</span>
                  </label>
                )
              )}
            </div>
          )}

          {/* MANUAL ANSWER QUESTIONS */}

          {[
            "Short Answer",
            "Descriptive Answer",
            "Programming/Code Answer",
          ].includes(question?.type) && (
            <textarea
              rows={
                question.type === "Short Answer"
                  ? 4
                  : 9
              }
              value={
                activeAttempt.answers?.[
                  question.id
                ] || ""
              }
              onChange={(e) =>
                saveAnswer(
                  question.id,
                  e.target.value
                )
              }
              placeholder={
                question.type ===
                "Programming/Code Answer"
                  ? "Write your code here..."
                  : "Type your answer here..."
              }
              style={{
                ...inputStyle,
                fontFamily:
                  question.type ===
                  "Programming/Code Answer"
                    ? "monospace"
                    : "inherit",
              }}
            />
          )}
        </div>

        {/* QUESTION PALETTE AND NAVIGATION */}

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>
            Question Palette
          </h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "9px",
            }}
          >
            {questionList.map(
              (item, index) => {
                const answer =
                  activeAttempt.answers?.[
                    item.id
                  ];

                const answered =
                  Array.isArray(answer)
                    ? answer.length > 0
                    : answer !== undefined &&
                      answer !== null &&
                      String(answer).trim() !== "";

                return (
                  <button
                    key={item.id}
                    onClick={() =>
                      setCurrentQuestion(index)
                    }
                    style={{
                      ...paletteButton,

                      background:
                        currentQuestion === index
                          ? colors.blue
                          : answered
                            ? "#dcfce7"
                            : "#f1f5f9",

                      color:
                        currentQuestion === index
                          ? "#fff"
                          : answered
                            ? "#166534"
                            : colors.dark,

                      border:
                        currentQuestion === index
                          ? `1px solid ${colors.blue}`
                          : `1px solid ${colors.border}`,
                    }}
                  >
                    {index + 1}
                  </button>
                );
              }
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "22px",
            }}
          >
            <button
              disabled={currentQuestion === 0}
              onClick={() =>
                setCurrentQuestion(
                  (prev) => prev - 1
                )
              }
              style={secondaryButton}
            >
              ← Previous
            </button>

            {currentQuestion <
            questionList.length - 1 ? (
              <button
                onClick={() =>
                  setCurrentQuestion(
                    (prev) => prev + 1
                  )
                }
                style={primaryButton}
              >
                Next →
              </button>
            ) : (
              <button
                onClick={() => finishTest(false)}
                disabled={submitting}
                style={{
                  ...buttonStyle,
                  background: colors.green,
                  color: "#fff",
                }}
              >
                {submitting
                  ? "Submitting..."
                  : "Submit Test"}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // STUDENT TEST LIST
  // ==========================================

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>
          My Lab Tests
        </h2>

        <p
          style={{
            color: colors.muted,
            marginBottom: 0,
          }}
        >
          View your assigned laboratory tests,
          check their schedules and attempt
          available examinations.
        </p>
      </div>

      {tests.length === 0 ? (
        <div style={cardStyle}>
          <h3>No Tests Available</h3>

          <p style={{ color: colors.muted }}>
            Your administrator has not published
            any tests assigned to you yet.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gap: "16px",
          }}
        >
          {tests.map((test) => {
            const testAttempts =
              getAttemptsForTest(test.id);

            const inProgress =
              testAttempts.find(
                (attempt) =>
                  attempt.status === "In Progress"
              );

            const availability =
              getTestAvailability(test);

            const remaining =
              hasAttemptsRemaining(test);

            let actionText = "Start Test";
            let disabled = false;

            if (inProgress) {
              actionText = "Resume Test";
            } else if (!remaining) {
              actionText = "Attempts Used";
              disabled = true;
            } else if (
              availability === "Upcoming"
            ) {
              actionText = "Not Started Yet";
              disabled = true;
            } else if (
              availability === "Closed"
            ) {
              actionText = "Test Closed";
              disabled = true;
            } else if (
              availability !== "Available"
            ) {
              actionText = "Schedule Unavailable";
              disabled = true;
            }

            return (
              <div
                key={test.id}
                style={cardStyle}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: "0 0 7px",
                      }}
                    >
                      {test.title}
                    </h3>

                    <p
                      style={{
                        color: colors.muted,
                        margin: 0,
                      }}
                    >
                      {test.labName}
                    </p>
                  </div>

                  <span
                    style={{
                      alignSelf: "flex-start",
                      padding: "6px 10px",
                      borderRadius: "20px",

                      background:
                        availability === "Available"
                          ? "#dcfce7"
                          : availability === "Closed"
                            ? "#fee2e2"
                            : "#dbeafe",

                      color:
                        availability === "Available"
                          ? "#166534"
                          : availability === "Closed"
                            ? "#991b1b"
                            : "#1d4ed8",

                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    {inProgress
                      ? "In Progress"
                      : availability}
                  </span>
                </div>

                <p style={{ marginTop: "14px" }}>
                  {test.description ||
                    "No description provided."}
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit,minmax(150px,1fr))",
                    gap: "12px",
                    margin: "16px 0",
                  }}
                >
                  <Info
                    label="Duration"
                    value={`${test.duration} minutes`}
                  />

                  <Info
                    label="Total Marks"
                    value={test.totalMarks}
                  />

                  <Info
                    label="Passing Marks"
                    value={test.passingMarks}
                  />

                  <Info
                    label="Questions"
                    value={
                      test.questions?.length || 0
                    }
                  />

                  <Info
                    label="Starts"
                    value={formatDate(
                      test.startDateTime
                    )}
                  />

                  <Info
                    label="Ends"
                    value={formatDate(
                      test.endDateTime
                    )}
                  />

                  <Info
                    label="Attempts"
                    value={`${
                      testAttempts.length
                    } / ${
                      test.maxAttempts === "Unlimited"
                        ? "Unlimited"
                        : test.maxAttempts || 1
                    }`}
                  />
                </div>

                <button
                  disabled={
                    disabled || submitting
                  }
                  onClick={() => {
                    if (inProgress) {
                      setActiveAttempt(inProgress);
                      setSelectedTest(test);

                      answersRef.current =
                        inProgress.answers || {};

                      setCurrentQuestion(0);
                    } else {
                      startTest(test);
                    }
                  }}
                  style={{
                    ...buttonStyle,

                    background: disabled
                      ? "#cbd5e1"
                      : colors.blue,

                    color: "#fff",

                    cursor: disabled
                      ? "not-allowed"
                      : "pointer",
                  }}
                >
                  {actionText}
                </button>

                {testAttempts.some(
                  (attempt) =>
                    attempt.status === "Submitted"
                ) && (
                  <p
                    style={{
                      color: colors.muted,
                      fontSize: "12px",
                    }}
                  >
                    You have submitted an attempt
                    for this test.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: "16px" }}>
        <button
          style={secondaryButton}
          onClick={loadStudentTests}
        >
          Refresh Tests
        </button>
      </div>
    </div>
  );
}

// ==========================================
// REUSABLE INFORMATION CARD
// ==========================================

function Info({ label, value }) {
  return (
    <div
      style={{
        background: "#f8fafc",
        border: `1px solid ${colors.border}`,
        borderRadius: "8px",
        padding: "11px",
      }}
    >
      <div
        style={{
          color: colors.muted,
          fontSize: "12px",
        }}
      >
        {label}
      </div>

      <strong
        style={{
          display: "block",
          marginTop: "4px",
          fontSize: "14px",
        }}
      >
        {value ?? "—"}
      </strong>
    </div>
  );
}

// ==========================================
// STYLES
// ==========================================

const pageStyle = {
  color: colors.dark,
  width: "100%",
};

const cardStyle = {
  background: "#fff",
  border: `1px solid ${colors.border}`,
  borderRadius: "12px",
  padding: "22px",
  marginBottom: "16px",
  boxSizing: "border-box",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  border: `1px solid ${colors.border}`,
  borderRadius: "8px",
  color: colors.dark,
  background: "#fff",
  boxSizing: "border-box",
  resize: "vertical",
};

const optionStyle = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "13px",
  background: "#f8fafc",
  border: `1px solid ${colors.border}`,
  borderRadius: "8px",
  cursor: "pointer",
};

const paletteButton = {
  width: "42px",
  height: "42px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 700,
};

const buttonStyle = {
  padding: "11px 16px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 700,
};

const primaryButton = {
  ...buttonStyle,
  background: colors.blue,
  color: "#fff",
};

const secondaryButton = {
  ...buttonStyle,
  background: "#e2e8f0",
  color: colors.dark,
};
