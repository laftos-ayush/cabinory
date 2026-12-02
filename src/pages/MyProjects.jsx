
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "Web Development",
  technologies: "",
  githubUrl: "",
  demoUrl: "",
  status: "Planning",
};

const PROJECT_STATUSES = ["Planning", "In Progress", "Completed"];

const PROJECT_CATEGORIES = [
  "Web Development",
  "App Development",
  "Desktop Application",
  "AI / Machine Learning",
  "Data Science",
  "Cybersecurity",
  "IoT",
  "Other",
];

export default function MyProjects({ uid }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // ==========================================
  // FETCH STUDENT PROJECTS
  // ==========================================

  const fetchProjects = async () => {
    if (!uid) {
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const projectsQuery = query(
        collection(db, "studentProjects"),
        where("studentId", "==", uid)
      );

      const snapshot = await getDocs(projectsQuery);

      const projectList = snapshot.docs.map((projectDoc) => ({
        id: projectDoc.id,
        ...projectDoc.data(),
      }));

      projectList.sort((a, b) => {
        const dateA = a.updatedAt?.toMillis?.() || 0;
        const dateB = b.updatedAt?.toMillis?.() || 0;
        return dateB - dateA;
      });

      setProjects(projectList);
    } catch (err) {
      console.error("Error fetching projects:", err);
      setError("Unable to load your projects. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadProjects = async () => {
      if (!uid) {
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const projectsQuery = query(
          collection(db, "studentProjects"),
          where("studentId", "==", uid)
        );

        const snapshot = await getDocs(projectsQuery);

        const projectList = snapshot.docs.map((projectDoc) => ({
          id: projectDoc.id,
          ...projectDoc.data(),
        }));

        projectList.sort((a, b) => {
          const dateA = a.updatedAt?.toMillis?.() || 0;
          const dateB = b.updatedAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        if (active) setProjects(projectList);
      } catch (err) {
        console.error("Error fetching projects:", err);
        if (active) {
          setError("Unable to load your projects. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProjects();

    return () => {
      active = false;
    };
  }, [uid]);

  // ==========================================
  // FORM HANDLING
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (project) => {
    setEditingId(project.id);

    setForm({
      title: project.title || "",
      description: project.description || "",
      category: project.category || "Other",
      technologies: Array.isArray(project.technologies)
        ? project.technologies.join(", ")
        : "",
      githubUrl: project.githubUrl || "",
      demoUrl: project.demoUrl || "",
      status: project.status || "Planning",
    });

    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const isValidUrl = (value) => {
    if (!value.trim()) return true;

    try {
      const url = new URL(value.trim());
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  };

  // ==========================================
  // SAVE PROJECT
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!uid) {
      setError("Please sign in again to save your project.");
      return;
    }

    if (!form.title.trim()) {
      setError("Please enter a project title.");
      return;
    }

    if (!isValidUrl(form.githubUrl)) {
      setError("Please enter a valid GitHub URL.");
      return;
    }

    if (!isValidUrl(form.demoUrl)) {
      setError("Please enter a valid demo URL.");
      return;
    }

    const projectData = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      technologies: form.technologies
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      githubUrl: form.githubUrl.trim(),
      demoUrl: form.demoUrl.trim(),
      status: form.status,
      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId) {
        const projectRef = doc(db, "studentProjects", editingId);

        await updateDoc(projectRef, projectData);

        setSuccess("Project updated successfully.");
      } else {
        await addDoc(collection(db, "studentProjects"), {
          ...projectData,
          studentId: uid,
          createdAt: serverTimestamp(),
        });

        setSuccess("Project saved successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);

      await fetchProjects();
    } catch (err) {
      console.error("Error saving project:", err);
      setError("Unable to save the project. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE PROJECT
  // ==========================================

  const handleDelete = async (projectId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteDoc(doc(db, "studentProjects", projectId));

      setProjects((previous) =>
        previous.filter((project) => project.id !== projectId)
      );

      setSuccess("Project deleted successfully.");
    } catch (err) {
      console.error("Error deleting project:", err);
      setError("Unable to delete the project. Please try again.");
    }
  };

  // ==========================================
  // FILTER PROJECTS
  // ==========================================

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (project.title || "").toLowerCase().includes(searchText) ||
        (project.description || "").toLowerCase().includes(searchText) ||
        (project.category || "").toLowerCase().includes(searchText) ||
        (project.technologies || []).some((technology) =>
          technology.toLowerCase().includes(searchText)
        );

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" || project.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [projects, search, statusFilter, categoryFilter]);

  const completedCount = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const inProgressCount = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  // ==========================================
  // STATUS CLASS
  // ==========================================

  const getStatusClass = (status) => {
    if (status === "Completed") return "mp-status-completed";
    if (status === "In Progress") return "mp-status-progress";
    return "mp-status-planning";
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="mp-container">
      <div className="mp-header">
        <div>
          <span className="mp-eyebrow">STUDENT WORKSPACE</span>
          <h1>My Projects</h1>
          <p>
            Organize your ideas, manage your work, and keep all your projects
            in one place.
          </p>
        </div>

        <button className="mp-primary-btn" onClick={openAddForm}>
          <span>＋</span> Add New Project
        </button>
      </div>

      {/* NOTIFICATIONS */}

      {error && <div className="mp-alert mp-alert-error">{error}</div>}
      {success && (
        <div className="mp-alert mp-alert-success">{success}</div>
      )}

      {/* PROJECT SUMMARY */}

      <div className="mp-stats">
        <div className="mp-stat-card">
          <div className="mp-stat-icon mp-icon-blue">📁</div>
          <div>
            <span>Total Projects</span>
            <strong>{projects.length}</strong>
          </div>
        </div>

        <div className="mp-stat-card">
          <div className="mp-stat-icon mp-icon-orange">⚙️</div>
          <div>
            <span>In Progress</span>
            <strong>{inProgressCount}</strong>
          </div>
        </div>

        <div className="mp-stat-card">
          <div className="mp-stat-icon mp-icon-green">✓</div>
          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
        </div>
      </div>

      {/* ADD / EDIT FORM */}

      {showForm && (
        <div className="mp-form-card">
          <div className="mp-form-heading">
            <div>
              <h2>{editingId ? "Edit Project" : "Create New Project"}</h2>
              <p>Enter the details of your project below.</p>
            </div>

            <button
              type="button"
              className="mp-close-btn"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mp-form-grid">
              <div className="mp-field mp-field-full">
                <label>Project Title *</label>
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Student Management System"
                  maxLength={120}
                  required
                />
              </div>

              <div className="mp-field mp-field-full">
                <label>Project Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what your project does..."
                  rows={4}
                  maxLength={2000}
                />
              </div>

              <div className="mp-field">
                <label>Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  {PROJECT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mp-field">
                <label>Project Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mp-field mp-field-full">
                <label>Technologies Used</label>
                <input
                  type="text"
                  name="technologies"
                  value={form.technologies}
                  onChange={handleChange}
                  placeholder="React, Firebase, JavaScript (separate with commas)"
                />
                <small>Separate each technology with a comma.</small>
              </div>

              <div className="mp-field">
                <label>GitHub Repository URL</label>
                <input
                  type="url"
                  name="githubUrl"
                  value={form.githubUrl}
                  onChange={handleChange}
                  placeholder="https://github.com/username/project"
                />
              </div>

              <div className="mp-field">
                <label>Live Demo URL</label>
                <input
                  type="url"
                  name="demoUrl"
                  value={form.demoUrl}
                  onChange={handleChange}
                  placeholder="https://your-project.com"
                />
              </div>
            </div>

            <div className="mp-form-actions">
              <button
                type="button"
                className="mp-secondary-btn"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="mp-primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Project"
                  : "Save Project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FILTERS */}

      <div className="mp-toolbar">
        <div className="mp-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search your projects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {PROJECT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All Categories</option>
          {PROJECT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* PROJECT LIST */}

      <div className="mp-project-heading">
        <div>
          <h2>Your Projects</h2>
          <span>
            {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "project" : "projects"} found
          </span>
        </div>
      </div>

      {loading ? (
        <div className="mp-state">
          <div className="mp-spinner"></div>
          <p>Loading your projects...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="mp-empty">
          <div className="mp-empty-icon">📂</div>
          <h3>
            {projects.length === 0
              ? "No projects yet"
              : "No matching projects"}
          </h3>
          <p>
            {projects.length === 0
              ? "Start building your project portfolio by adding your first project."
              : "Try changing your search or filters."}
          </p>

          {projects.length === 0 && (
            <button className="mp-primary-btn" onClick={openAddForm}>
              ＋ Create Your First Project
            </button>
          )}
        </div>
      ) : (
        <div className="mp-project-grid">
          {filteredProjects.map((project) => (
            <article className="mp-project-card" key={project.id}>
              <div className="mp-card-top">
                <div className="mp-project-icon">📁</div>
                <span className={`mp-status ${getStatusClass(project.status)}`}>
                  {project.status || "Planning"}
                </span>
              </div>

              <span className="mp-category">
                {project.category || "Other"}
              </span>

              <h3>{project.title}</h3>

              <p className="mp-description">
                {project.description || "No description added."}
              </p>

              {project.technologies?.length > 0 && (
                <div className="mp-technologies">
                  {project.technologies.slice(0, 5).map((technology, index) => (
                    <span key={`${technology}-${index}`}>{technology}</span>
                  ))}
                  {project.technologies.length > 5 && (
                    <span>+{project.technologies.length - 5}</span>
                  )}
                </div>
              )}

              <div className="mp-links">
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ↗ GitHub
                  </a>
                )}

                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ↗ Live Demo
                  </a>
                )}
              </div>

              <div className="mp-card-footer">
                <span>Project workspace</span>

                <div>
                  <button
                    type="button"
                    className="mp-edit-btn"
                    onClick={() => openEditForm(project)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="mp-delete-btn"
                    onClick={() => handleDelete(project.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <style>{`
        .mp-container {
          width: 100%;
          color: #172033;
          font-family: inherit;
          padding-bottom: 30px;
        }

        .mp-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 26px;
        }

        .mp-eyebrow {
          display: inline-block;
          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
          margin-bottom: 8px;
        }

        .mp-header h1 {
          font-size: clamp(25px, 3vw, 32px);
          margin: 0 0 8px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .mp-header p {
          color: #718096;
          font-size: 14px;
          margin: 0;
          line-height: 1.6;
        }

        .mp-primary-btn,
        .mp-secondary-btn {
          border: none;
          border-radius: 10px;
          padding: 12px 18px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s ease;
          white-space: nowrap;
        }

        .mp-primary-btn {
          background: #2563eb;
          color: white;
          box-shadow: 0 5px 14px rgba(37, 99, 235, 0.15);
        }

        .mp-primary-btn:hover {
          background: #1d4ed8;
          transform: translateY(-2px);
        }

        .mp-primary-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .mp-secondary-btn {
          background: #eef2f7;
          color: #334155;
        }

        .mp-secondary-btn:hover {
          background: #e2e8f0;
        }

        .mp-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 25px;
        }

        .mp-stat-card {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 20px;
          border: 1px solid #e9edf3;
          border-radius: 14px;
          background: white;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.025);
        }

        .mp-stat-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          font-size: 19px;
        }

        .mp-icon-blue { background: #eaf2ff; }
        .mp-icon-orange { background: #fff4e5; }
        .mp-icon-green { background: #e8f8ef; }

        .mp-stat-card span {
          display: block;
          color: #718096;
          font-size: 12px;
          margin-bottom: 5px;
        }

        .mp-stat-card strong {
          font-size: 23px;
          font-weight: 800;
        }

        .mp-alert {
          padding: 13px 16px;
          border-radius: 10px;
          margin-bottom: 18px;
          font-size: 13px;
        }

        .mp-alert-error {
          color: #b42318;
          background: #fff1f0;
          border: 1px solid #ffd6d2;
        }

        .mp-alert-success {
          color: #067647;
          background: #ecfdf3;
          border: 1px solid #abefc6;
        }

        .mp-form-card {
          background: white;
          border: 1px solid #e5eaf1;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 25px;
          box-shadow: 0 8px 25px rgba(15, 23, 42, 0.04);
          animation: mp-enter 0.25s ease;
        }

        @keyframes mp-enter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .mp-form-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 22px;
        }

        .mp-form-heading h2 {
          margin: 0 0 6px;
          font-size: 19px;
        }

        .mp-form-heading p {
          margin: 0;
          color: #718096;
          font-size: 13px;
        }

        .mp-close-btn {
          border: none;
          background: #f1f5f9;
          color: #475569;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          font-size: 23px;
          cursor: pointer;
        }

        .mp-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .mp-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .mp-field-full {
          grid-column: 1 / -1;
        }

        .mp-field label {
          font-size: 12px;
          font-weight: 700;
          color: #334155;
        }

        .mp-field input,
        .mp-field textarea,
        .mp-field select,
        .mp-toolbar select {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #dce3ec;
          border-radius: 9px;
          padding: 11px 12px;
          background: #fff;
          color: #1e293b;
          font-family: inherit;
          font-size: 13px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .mp-field input:focus,
        .mp-field textarea:focus,
        .mp-field select:focus,
        .mp-toolbar select:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .mp-field textarea {
          resize: vertical;
        }

        .mp-field small {
          color: #94a3b8;
          font-size: 11px;
        }

        .mp-form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
        }

        .mp-toolbar {
          display: flex;
          gap: 12px;
          margin-bottom: 25px;
        }

        .mp-search {
          display: flex;
          align-items: center;
          gap: 9px;
          flex: 1;
          min-width: 150px;
          border: 1px solid #dce3ec;
          border-radius: 9px;
          padding: 0 12px;
          background: white;
        }

        .mp-search span {
          font-size: 22px;
          color: #94a3b8;
        }

        .mp-search input {
          width: 100%;
          border: none;
          outline: none;
          padding: 12px 0;
          font-size: 13px;
          background: transparent;
          color: #1e293b;
        }

        .mp-toolbar select {
          width: auto;
          min-width: 145px;
        }

        .mp-project-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .mp-project-heading h2 {
          margin: 0 0 5px;
          font-size: 18px;
          font-weight: 800;
        }

        .mp-project-heading span {
          color: #94a3b8;
          font-size: 12px;
        }

        .mp-project-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .mp-project-card {
          min-width: 0;
          background: white;
          border: 1px solid #e7ecf2;
          border-radius: 15px;
          padding: 20px;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .mp-project-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.06);
        }

        .mp-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .mp-project-icon {
          width: 42px;
          height: 42px;
          border-radius: 11px;
          background: #edf4ff;
          display: grid;
          place-items: center;
          font-size: 20px;
        }

        .mp-status {
          font-size: 10px;
          font-weight: 800;
          padding: 6px 10px;
          border-radius: 20px;
        }

        .mp-status-planning {
          color: #475569;
          background: #f1f5f9;
        }

        .mp-status-progress {
          color: #b45309;
          background: #fff4df;
        }

        .mp-status-completed {
          color: #067647;
          background: #e8f8ef;
        }

        .mp-category {
          display: inline-block;
          color: #2563eb;
          font-size: 11px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .mp-project-card h3 {
          margin: 0 0 9px;
          font-size: 17px;
          overflow-wrap: anywhere;
        }

        .mp-description {
          color: #718096;
          font-size: 12px;
          line-height: 1.7;
          min-height: 40px;
          margin: 0 0 15px;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        .mp-technologies {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 15px;
        }

        .mp-technologies span {
          background: #f1f5f9;
          color: #475569;
          border-radius: 6px;
          padding: 5px 8px;
          font-size: 10px;
          font-weight: 600;
        }

        .mp-links {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          min-height: 18px;
          margin-bottom: 16px;
        }

        .mp-links a {
          color: #2563eb;
          text-decoration: none;
          font-size: 11px;
          font-weight: 700;
        }

        .mp-links a:hover {
          text-decoration: underline;
        }

        .mp-card-footer {
          border-top: 1px solid #edf0f4;
          padding-top: 13px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .mp-card-footer > span {
          color: #94a3b8;
          font-size: 10px;
        }

        .mp-card-footer > div {
          display: flex;
          gap: 12px;
        }

        .mp-edit-btn,
        .mp-delete-btn {
          border: none;
          background: none;
          cursor: pointer;
          font-size: 11px;
          font-weight: 700;
          padding: 3px;
        }

        .mp-edit-btn { color: #2563eb; }
        .mp-delete-btn { color: #dc2626; }

        .mp-state,
        .mp-empty {
          background: white;
          border: 1px dashed #dce3ec;
          border-radius: 15px;
          padding: 50px 20px;
          text-align: center;
        }

        .mp-state p,
        .mp-empty p {
          color: #94a3b8;
          font-size: 13px;
        }

        .mp-spinner {
          width: 28px;
          height: 28px;
          border: 3px solid #dbeafe;
          border-top-color: #2563eb;
          border-radius: 50%;
          margin: 0 auto 12px;
          animation: mp-spin 0.8s linear infinite;
        }

        @keyframes mp-spin {
          to { transform: rotate(360deg); }
        }

        .mp-empty-icon {
          font-size: 40px;
          margin-bottom: 12px;
        }

        .mp-empty h3 {
          margin: 0;
          font-size: 18px;
        }

        .mp-empty .mp-primary-btn {
          margin-top: 12px;
        }

        @media (max-width: 700px) {
          .mp-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .mp-stats {
            gap: 10px;
          }

          .mp-stat-card {
            padding: 13px;
            gap: 9px;
          }

          .mp-stat-icon {
            width: 35px;
            height: 35px;
            font-size: 15px;
          }

          .mp-stat-card span {
            font-size: 10px;
          }

          .mp-stat-card strong {
            font-size: 19px;
          }

          .mp-toolbar {
            flex-wrap: wrap;
          }

          .mp-search {
            flex-basis: 100%;
          }

          .mp-toolbar select {
            flex: 1;
            min-width: 0;
          }

          .mp-project-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 480px) {
          .mp-form-card {
            padding: 17px;
          }

          .mp-form-grid {
            grid-template-columns: 1fr;
          }

          .mp-field-full {
            grid-column: auto;
          }

          .mp-stats {
            grid-template-columns: 1fr;
          }

          .mp-stat-card {
            padding: 14px;
          }

          .mp-form-actions {
            flex-direction: column-reverse;
          }

          .mp-form-actions button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
