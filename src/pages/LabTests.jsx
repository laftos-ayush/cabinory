
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  doc,
  writeBatch,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

const QUESTION_TYPES = [
  "Multiple Choice",
  "True/False",
  "Multiple Select",
  "Short Answer",
  "Descriptive Answer",
  "Programming/Code Answer",
];

const emptyQuestion = () => ({
  id: crypto.randomUUID(),
  type: "Multiple Choice",
  text: "",
  imageUrl: "",
  marks: 1,
  options: ["", "", "", ""],
  correctAnswer: "",
  expectedAnswer: "",
});

const emptyTest = () => ({
  title: "",
  description: "",
  instructions: "",
  labId: "",
  targetType: "All Students",
  department: "",
  semester: "",
  assignedStudentIds: [],
  startDateTime: "",
  endDateTime: "",
  duration: 30,
  maxAttempts: "1",
  totalMarks: 0,
  passingMarks: 0,
  status: "Draft",
  questions: [emptyQuestion()],
});

const styles = {
  page: {
    background: "#f8fafc",
    minHeight: "100vh",
    padding: "24px",
    color: "#0f172a",
  },
  card: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "18px",
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#fff",
    color: "#0f172a",
    boxSizing: "border-box",
    marginTop: "6px",
  },
  label: {
    display: "block",
    fontWeight: 600,
    fontSize: "13px",
    marginBottom: "14px",
    color: "#334155",
  },
  button: {
    padding: "10px 15px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: 600,
  },
};

export default function LabTests() {
  const [tests, setTests] = useState([]);
  const [labs, setLabs] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyTest());
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [testSnap, labSnap, studentSnap] = await Promise.all([
        getDocs(collection(db, "labTests")),
        getDocs(collection(db, "labs")),
        getDocs(collection(db, "users")),
      ]);

      setTests(
        testSnap.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setLabs(
        labSnap.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setStudents(
        studentSnap.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .filter(
            (student) =>
              student.role === "student" &&
              student.status !== "Inactive"
          )
      );
    } catch (err) {
      console.error(err);
      setError("Could not load Lab Tests data. Please check Firestore permissions.");
    } finally {
      setLoading(false);
    }
  }

  const departments = useMemo(
    () =>
      [...new Set(students.map((s) => s.department).filter(Boolean))],
    [students]
  );

  const semesters = useMemo(
    () =>
      [...new Set(students.map((s) => String(s.semester)).filter(Boolean))],
    [students]
  );

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateQuestion(index, field, value) {
    setForm((prev) => {
      const questions = [...prev.questions];
      questions[index] = { ...questions[index], [field]: value };
      return { ...prev, questions };
    });
  }

  function updateOption(questionIndex, optionIndex, value) {
    setForm((prev) => {
      const questions = [...prev.questions];
      const options = [...questions[questionIndex].options];
      options[optionIndex] = value;
      questions[questionIndex] = {
        ...questions[questionIndex],
        options,
      };
      return { ...prev, questions };
    });
  }

  function addQuestion() {
    setForm((prev) => ({
      ...prev,
      questions: [...prev.questions, emptyQuestion()],
    }));
  }

  function removeQuestion(index) {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  }

  function calculateTotalMarks() {
    return form.questions.reduce(
      (total, question) => total + Number(question.marks || 0),
      0
    );
  }

  function getAssignedStudents() {
    if (form.targetType === "All Students") {
      return students.map((student) => student.id);
    }

    if (form.targetType === "Department") {
      return students
        .filter((student) => student.department === form.department)
        .map((student) => student.id);
    }

    if (form.targetType === "Semester") {
      return students
        .filter(
          (student) => String(student.semester) === String(form.semester)
        )
        .map((student) => student.id);
    }

    return form.assignedStudentIds;
  }

  function validateForm() {
    if (!form.title.trim()) return "Enter a test title.";
    if (!form.labId) return "Select a laboratory.";
    if (!form.startDateTime || !form.endDateTime) {
      return "Enter both the start and end date/time.";
    }

    if (
      new Date(form.endDateTime).getTime() <=
      new Date(form.startDateTime).getTime()
    ) {
      return "The test end time must be after the start time.";
    }

    if (Number(form.duration) <= 0) return "Enter a valid test duration.";
    if (form.questions.length === 0) return "Add at least one question.";

    for (let i = 0; i < form.questions.length; i++) {
      const question = form.questions[i];

      if (!question.text.trim()) {
        return `Enter the text for question ${i + 1}.`;
      }

      if (Number(question.marks) <= 0) {
        return `Enter valid marks for question ${i + 1}.`;
      }

      if (
        ["Multiple Choice", "Multiple Select"].includes(question.type) &&
        question.options.filter((option) => option.trim()).length < 2
      ) {
        return `Question ${i + 1} needs at least two options.`;
      }

      if (
        ["Multiple Choice", "True/False", "Multiple Select"].includes(
          question.type
        ) &&
        !question.correctAnswer
      ) {
        return `Set the correct answer for question ${i + 1}.`;
      }

      if (
        ["Short Answer", "Descriptive Answer", "Programming/Code Answer"].includes(
          question.type
        ) &&
        !question.expectedAnswer.trim()
      ) {
        return `Enter the evaluation guide for question ${i + 1}.`;
      }
    }

    if (form.targetType === "Department" && !form.department) {
      return "Select a department.";
    }

    if (form.targetType === "Semester" && !form.semester) {
      return "Select a semester.";
    }

    if (getAssignedStudents().length === 0) {
      return "No students are selected for this test.";
    }

    if (
      Number(form.passingMarks) < 0 ||
      Number(form.passingMarks) > calculateTotalMarks()
    ) {
      return "Passing marks cannot exceed total marks.";
    }

    return "";
  }

  async function handleSave(statusOverride) {
    const validationError = validateForm();

    if (validationError) {
      alert(validationError);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const assignedStudentIds = getAssignedStudents();
      const totalMarks = calculateTotalMarks();

      const publicQuestions = form.questions.map((question) => ({
        id: question.id,
        type: question.type,
        text: question.text.trim(),
        imageUrl: question.imageUrl.trim(),
        marks: Number(question.marks),
        options: ["Multiple Choice", "Multiple Select"].includes(question.type)
          ? question.options.filter((option) => option.trim())
          : question.type === "True/False"
            ? ["True", "False"]
            : [],
      }));

      const answerData = {};

      form.questions.forEach((question) => {
        answerData[question.id] = {
          correctAnswer: question.correctAnswer,
          expectedAnswer: question.expectedAnswer,
          questionType: question.type,
        };
      });

      const selectedLab = labs.find((lab) => lab.id === form.labId);

      const testData = {
        title: form.title.trim(),
        description: form.description.trim(),
        instructions: form.instructions.trim(),
        labId: form.labId,
        labName: selectedLab?.labName || "Laboratory",
        targetType: form.targetType,
        department: form.targetType === "Department" ? form.department : "",
        semester: form.targetType === "Semester" ? form.semester : "",
        assignedStudentIds,
        startDateTime: form.startDateTime,
        endDateTime: form.endDateTime,
        duration: Number(form.duration),
        maxAttempts: form.maxAttempts === "Unlimited"
          ? "Unlimited"
          : Number(form.maxAttempts),
        totalMarks,
        passingMarks: Number(form.passingMarks),
        status: statusOverride || form.status,
        questions: publicQuestions,
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      const testRef = editingId
        ? doc(db, "labTests", editingId)
        : doc(collection(db, "labTests"));

      batch.set(
        testRef,
        {
          ...testData,
          ...(!editingId ? { createdAt: serverTimestamp() } : {}),
        },
        { merge: true }
      );

      const answerRef = doc(db, "labTestAnswerKeys", testRef.id);

      batch.set(
        answerRef,
        {
          testId: testRef.id,
          answers: answerData,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await batch.commit();

      alert("Lab Test saved successfully.");

      setShowForm(false);
      setEditingId(null);
      setForm(emptyTest());
      await loadData();
    } catch (err) {
      console.error(err);
      setError(
        "Unable to save the test. Firestore security rules may need the Lab Tests permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(test) {
    try {
      const answerSnap = await getDocs(collection(db, "labTestAnswerKeys"));
      const answerDoc = answerSnap.docs.find((item) => item.id === test.id);

      if (!answerDoc) {
        alert("The answer key for this test could not be found.");
        return;
      }

      const answers = answerDoc.data().answers || {};

      setForm({
        ...emptyTest(),
        ...test,
        questions: (test.questions || []).map((question) => ({
          ...question,
          options:
            question.options?.length > 0
              ? question.options
              : ["", "", "", ""],
          correctAnswer: answers[question.id]?.correctAnswer || "",
          expectedAnswer: answers[question.id]?.expectedAnswer || "",
        })),
      });

      setEditingId(test.id);
      setShowForm(true);
    } catch (err) {
      console.error(err);
      alert("Could not open this test for editing.");
    }
  }

  async function handleDelete(test) {
    const confirmed = window.confirm(
      `Delete "${test.title}"? This will also delete its answer key.`
    );

    if (!confirmed) return;

    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, "labTests", test.id));
      batch.delete(doc(db, "labTestAnswerKeys", test.id));
      await batch.commit();

      await loadData();
      alert("Test deleted.");
    } catch (err) {
      console.error(err);
      alert("Could not delete this test. Check Firestore permissions.");
    }
  }

  function openNewTest() {
    setEditingId(null);
    setForm(emptyTest());
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyTest());
  }

  const filteredTests = tests.filter((test) => {
    const matchesSearch = test.title
      ?.toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter = filter === "All" || test.status === filter;

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: tests.length,
    published: tests.filter((test) => test.status === "Published").length,
    drafts: tests.filter((test) => test.status === "Draft").length,
  };

  return (
    <div style={styles.page}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "22px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "25px" }}>Lab Test Management</h2>
          <p style={{ color: "#64748b", marginBottom: 0 }}>
            Create tests, assign students and manage examinations.
          </p>
        </div>

        <button
          onClick={openNewTest}
          style={{
            ...styles.button,
            background: "#2563eb",
            color: "#fff",
          }}
        >
          + Create New Test
        </button>
      </div>

      {error && (
        <div
          style={{
            ...styles.card,
            color: "#b91c1c",
            background: "#fef2f2",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        {[
          ["Total Tests", stats.total],
          ["Published", stats.published],
          ["Drafts", stats.drafts],
        ].map(([label, value]) => (
          <div key={label} style={styles.card}>
            <div style={{ color: "#64748b", fontSize: "13px" }}>{label}</div>
            <div style={{ fontSize: "27px", fontWeight: 700 }}>{value}</div>
          </div>
        ))}
      </div>

      {!showForm ? (
        <div style={styles.card}>
          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "18px",
            }}
          >
            <input
              style={{ ...styles.input, maxWidth: "300px", marginTop: 0 }}
              placeholder="Search tests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              style={{ ...styles.input, maxWidth: "180px", marginTop: 0 }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
            </select>
          </div>

          {loading ? (
            <p>Loading tests...</p>
          ) : filteredTests.length === 0 ? (
            <p style={{ color: "#64748b" }}>No tests found. Create your first test.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    {["Test", "Laboratory", "Questions", "Marks", "Status", "Actions"].map(
                      (heading) => (
                        <th key={heading} style={{ padding: "12px", fontSize: "13px" }}>
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody>
                  {filteredTests.map((test) => (
                    <tr key={test.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "12px" }}>
                        <strong>{test.title}</strong>
                        <div style={{ color: "#64748b", fontSize: "12px" }}>
                          {test.targetType}
                        </div>
                      </td>
                      <td style={{ padding: "12px" }}>{test.labName}</td>
                      <td style={{ padding: "12px" }}>{test.questions?.length || 0}</td>
                      <td style={{ padding: "12px" }}>{test.totalMarks}</td>
                      <td style={{ padding: "12px" }}>
                        <span
                          style={{
                            padding: "5px 9px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            background:
                              test.status === "Published" ? "#dcfce7" : "#f1f5f9",
                            color:
                              test.status === "Published" ? "#166534" : "#475569",
                          }}
                        >
                          {test.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                        <button
                          onClick={() => handleEdit(test)}
                          style={{
                            ...styles.button,
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            marginRight: "6px",
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(test)}
                          style={{
                            ...styles.button,
                            background: "#fee2e2",
                            color: "#b91c1c",
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          <div style={styles.card}>
            <h3>{editingId ? "Edit Lab Test" : "Create Lab Test"}</h3>

            <label style={styles.label}>
              Test Title *
              <input
                style={styles.input}
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Example: Programming Practical Test"
              />
            </label>

            <label style={styles.label}>
              Description
              <textarea
                style={styles.input}
                rows="3"
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
              />
            </label>

            <label style={styles.label}>
              Student Instructions
              <textarea
                style={styles.input}
                rows="3"
                value={form.instructions}
                onChange={(e) => updateField("instructions", e.target.value)}
                placeholder="Explain the rules and instructions for students..."
              />
            </label>

            <label style={styles.label}>
              Laboratory *
              <select
                style={styles.input}
                value={form.labId}
                onChange={(e) => updateField("labId", e.target.value)}
              >
                <option value="">Select Laboratory</option>
                {labs.map((lab) => (
                  <option key={lab.id} value={lab.id}>
                    {lab.labName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={styles.card}>
            <h3>Assign Test to Students</h3>

            <label style={styles.label}>
              Target Audience *
              <select
                style={styles.input}
                value={form.targetType}
                onChange={(e) => {
                  updateField("targetType", e.target.value);
                  updateField("assignedStudentIds", []);
                }}
              >
                <option>All Students</option>
                <option>Department</option>
                <option>Semester</option>
                <option>Individual Students</option>
              </select>
            </label>

            {form.targetType === "Department" && (
              <label style={styles.label}>
                Department *
                <select
                  style={styles.input}
                  value={form.department}
                  onChange={(e) => updateField("department", e.target.value)}
                >
                  <option value="">Select Department</option>
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </label>
            )}

            {form.targetType === "Semester" && (
              <label style={styles.label}>
                Semester *
                <select
                  style={styles.input}
                  value={form.semester}
                  onChange={(e) => updateField("semester", e.target.value)}
                >
                  <option value="">Select Semester</option>
                  {semesters.map((semester) => (
                    <option key={semester}>{semester}</option>
                  ))}
                </select>
              </label>
            )}

            {form.targetType === "Individual Students" && (
              <div>
                <p style={{ fontSize: "13px", color: "#64748b" }}>
                  Select the students who should receive this test.
                </p>

                <div
                  style={{
                    maxHeight: "230px",
                    overflowY: "auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "12px",
                  }}
                >
                  {students.map((student) => (
                    <label
                      key={student.id}
                      style={{
                        display: "flex",
                        gap: "9px",
                        alignItems: "center",
                        padding: "7px",
                        fontSize: "13px",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.assignedStudentIds.includes(student.id)}
                        onChange={(e) => {
                          const selected = e.target.checked
                            ? [...form.assignedStudentIds, student.id]
                            : form.assignedStudentIds.filter(
                                (id) => id !== student.id
                              );
                          updateField("assignedStudentIds", selected);
                        }}
                      />
                      {student.name || student.fullName || student.email || student.id}
                      {student.rollNumber ? ` (${student.rollNumber})` : ""}
                    </label>
                  ))}

                  {students.length === 0 && <p>No active students found.</p>}
                </div>
              </div>
            )}

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              Students selected: {getAssignedStudents().length}
            </p>
          </div>

          <div style={styles.card}>
            <h3>Test Schedule and Settings</h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))",
                gap: "12px",
              }}
            >
              <label style={styles.label}>
                Start Date and Time *
                <input
                  type="datetime-local"
                  style={styles.input}
                  value={form.startDateTime}
                  onChange={(e) => updateField("startDateTime", e.target.value)}
                />
              </label>

              <label style={styles.label}>
                End Date and Time *
                <input
                  type="datetime-local"
                  style={styles.input}
                  value={form.endDateTime}
                  onChange={(e) => updateField("endDateTime", e.target.value)}
                />
              </label>

              <label style={styles.label}>
                Duration (minutes) *
                <input
                  type="number"
                  min="1"
                  style={styles.input}
                  value={form.duration}
                  onChange={(e) => updateField("duration", e.target.value)}
                />
              </label>

              <label style={styles.label}>
                Maximum Attempts *
                <select
                  style={styles.input}
                  value={form.maxAttempts}
                  onChange={(e) => updateField("maxAttempts", e.target.value)}
                >
                  <option value="1">1 Attempt</option>
                  <option value="2">2 Attempts</option>
                  <option value="3">3 Attempts</option>
                  <option value="Unlimited">Unlimited</option>
                </select>
              </label>

              <label style={styles.label}>
                Passing Marks *
                <input
                  type="number"
                  min="0"
                  style={styles.input}
                  value={form.passingMarks}
                  onChange={(e) => updateField("passingMarks", e.target.value)}
                />
              </label>
            </div>

            <p style={{ color: "#475569" }}>
              Total marks are calculated automatically from your questions:{" "}
              <strong>{calculateTotalMarks()}</strong>
            </p>
          </div>

          <div style={styles.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <h3>Questions ({form.questions.length})</h3>
              <button
                onClick={addQuestion}
                style={{
                  ...styles.button,
                  background: "#dbeafe",
                  color: "#1d4ed8",
                }}
              >
                + Add Question
              </button>
            </div>

            {form.questions.map((question, index) => (
              <div
                key={question.id}
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "16px",
                  marginTop: "16px",
                  background: "#fbfdff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <h4>Question {index + 1}</h4>
                  <button
                    onClick={() => removeQuestion(index)}
                    style={{
                      ...styles.button,
                      background: "#fee2e2",
                      color: "#b91c1c",
                    }}
                  >
                    Remove
                  </button>
                </div>

                <label style={styles.label}>
                  Question Type *
                  <select
                    style={styles.input}
                    value={question.type}
                    onChange={(e) => {
                      updateQuestion(index, "type", e.target.value);
                      updateQuestion(index, "correctAnswer", "");
                      updateQuestion(index, "expectedAnswer", "");
                    }}
                  >
                    {QUESTION_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label style={styles.label}>
                  Question Text *
                  <textarea
                    style={styles.input}
                    rows="3"
                    value={question.text}
                    onChange={(e) =>
                      updateQuestion(index, "text", e.target.value)
                    }
                    placeholder="Enter your question..."
                  />
                </label>

                <label style={styles.label}>
                  Image URL (optional)
                  <input
                    style={styles.input}
                    value={question.imageUrl}
                    onChange={(e) =>
                      updateQuestion(index, "imageUrl", e.target.value)
                    }
                    placeholder="Paste a publicly accessible image URL"
                  />
                </label>

                {question.imageUrl && (
                  <img
                    src={question.imageUrl}
                    alt="Question preview"
                    style={{
                      maxWidth: "240px",
                      maxHeight: "160px",
                      objectFit: "contain",
                      marginBottom: "14px",
                      borderRadius: "7px",
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}

                <label style={styles.label}>
                  Marks *
                  <input
                    type="number"
                    min="1"
                    style={styles.input}
                    value={question.marks}
                    onChange={(e) =>
                      updateQuestion(index, "marks", e.target.value)
                    }
                  />
                </label>

                {["Multiple Choice", "Multiple Select"].includes(question.type) && (
                  <>
                    <strong style={{ fontSize: "13px" }}>Answer Options</strong>

                    {question.options.map((option, optionIndex) => (
                      <label key={optionIndex} style={styles.label}>
                        Option {optionIndex + 1}
                        <input
                          style={styles.input}
                          value={option}
                          onChange={(e) =>
                            updateOption(index, optionIndex, e.target.value)
                          }
                        />
                      </label>
                    ))}

                    <label style={styles.label}>
                      {question.type === "Multiple Select"
                        ? "Correct Options (separate with commas) *"
                        : "Correct Option *"}
                      <input
                        style={styles.input}
                        value={question.correctAnswer}
                        onChange={(e) =>
                          updateQuestion(index, "correctAnswer", e.target.value)
                        }
                        placeholder={
                          question.type === "Multiple Select"
                            ? "Example: Option 1, Option 3"
                            : "Enter the exact correct option text"
                        }
                      />
                    </label>
                  </>
                )}

                {question.type === "True/False" && (
                  <label style={styles.label}>
                    Correct Answer *
                    <select
                      style={styles.input}
                      value={question.correctAnswer}
                      onChange={(e) =>
                        updateQuestion(index, "correctAnswer", e.target.value)
                      }
                    >
                      <option value="">Select Answer</option>
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </select>
                  </label>
                )}

                {[
                  "Short Answer",
                  "Descriptive Answer",
                  "Programming/Code Answer",
                ].includes(question.type) && (
                  <label style={styles.label}>
                    Expected Answer / Evaluation Guide *
                    <textarea
                      style={styles.input}
                      rows="4"
                      value={question.expectedAnswer}
                      onChange={(e) =>
                        updateQuestion(index, "expectedAnswer", e.target.value)
                      }
                      placeholder="Enter the answer guide or grading criteria for manual evaluation..."
                    />
                  </label>
                )}
              </div>
            ))}
          </div>

          <div style={styles.card}>
            <h3>Save Test</h3>

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              Draft tests are not available to students. Published tests will
              appear in the assigned students' test list.
            </p>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                disabled={saving}
                onClick={() => handleSave("Draft")}
                style={{
                  ...styles.button,
                  background: "#e2e8f0",
                  color: "#334155",
                }}
              >
                {saving ? "Saving..." : "Save as Draft"}
              </button>

              <button
                disabled={saving}
                onClick={() => handleSave("Published")}
                style={{
                  ...styles.button,
                  background: "#2563eb",
                  color: "#fff",
                }}
              >
                {saving ? "Saving..." : "Publish Test"}
              </button>

              <button
                disabled={saving}
                onClick={closeForm}
                style={{
                  ...styles.button,
                  background: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
