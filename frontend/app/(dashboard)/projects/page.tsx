
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  createProject,
  getProjects,
  updateProject,
  updateProjectStatus,
  updateProjectVisibility,
  type Project,
  type ProjectCreate,
  type ProjectCategory,
  type ProjectStatus,
} from "@/lib/api/projects";

import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-context";
import DashboardHeader from "@/components/layout/dashboard-header";

const CATEGORIES: Record<ProjectCategory, string> = {
  general: "General",
  education: "Education",
  health: "Health",
  relief: "Relief",
  community_development: "Community Development",
  other: "Other",
};

const inputClass =
  "min-h-12 w-full min-w-0 rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary";

const primaryButton =
  "min-h-12 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50";

const secondaryButton =
  "min-h-12 rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold transition hover:bg-background disabled:opacity-50";

function today(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function emptyForm(): ProjectCreate {
  return {
    name: "",
    description: "",
    category: "general",
    start_date: today(),
    end_date: null,
    status: "active",
    is_public: false,
    completion_details: null,
  };
}

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  return new Date(
    `${value}T00:00:00Z`,
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function ProjectsPage() {
  const user = useAuth();

  if (user.role !== "admin") {
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold">
          Access Denied
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Only administrators can manage projects.
        </p>
      </div>
    );
  }

  return <ProjectManagement />;
}

function ProjectManagement() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Completion details are collected before changing an active project
  // to completed, so the admin can publish a meaningful project outcome.
  const [completionTarget, setCompletionTarget] =
    useState<Project | null>(null);
  const [completionDraft, setCompletionDraft] = useState("");

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<ProjectCreate>(emptyForm);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<"all" | ProjectStatus>("all");

  // =========================================
  // INITIAL DATA LOAD
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getProjects()
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
          setLoadError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshProjects() {
    setLoading(true);
    setLoadError("");

    try {
      setProjects(await getProjects());
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // =========================================
  // FORM MANAGEMENT
  // =========================================

  function updateField<K extends keyof ProjectCreate>(
    key: K,
    value: ProjectCreate[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(project: Project) {
    setEditingId(project.id);

    setForm({
      name: project.name,
      description: project.description,
      category: project.category,
      start_date: project.start_date,
      end_date: project.end_date,
      status: project.status,
      is_public: project.is_public,
      completion_details: project.completion_details,
    });

    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
    setError("");
  }

  function replaceProject(project: Project) {
    setProjects((previous) => {
      const exists = previous.some(
        (item) => item.id === project.id,
      );

      if (!exists) {
        return [project, ...previous];
      }

      return previous.map((item) =>
        item.id === project.id ? project : item,
      );
    });
  }

  // =========================================
  // CREATE / EDIT PROJECT
  // =========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (busy) return;

    setError("");
    setSuccess("");

    const payload: ProjectCreate = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
    };

    if (payload.name.length < 3) {
      setError(
        "Project name must contain at least 3 characters.",
      );
      return;
    }

    if (payload.description.length < 5) {
      setError("Please enter a valid description.");
      return;
    }

    if (!payload.start_date) {
      setError("Start date is required.");
      return;
    }

    if (
      payload.end_date &&
      payload.end_date < payload.start_date
    ) {
      setError("End date cannot be before start date.");
      return;
    }

    if (
      payload.status === "completed" &&
      !payload.end_date
    ) {
      setError("Completed projects require an end date.");
      return;
    }

    if (
      payload.status === "completed" &&
      (payload.completion_details ?? "").trim().length > 0 &&
      (payload.completion_details ?? "").trim().length < 5
    ) {
      setError("Completion details must contain at least 5 characters.");
      return;
    }

    payload.completion_details =
      payload.status === "completed"
        ? (payload.completion_details ?? "").trim() || null
        : payload.completion_details;

    setBusy(true);

    try {
      const result = editingId
        ? await updateProject(editingId, payload)
        : await createProject(payload);

      replaceProject(result);

      setSuccess(
        editingId
          ? "Project updated successfully."
          : "Project created successfully.",
      );

      closeForm();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // STATUS & VISIBILITY
  // =========================================

  async function changeStatus(project: Project) {
    if (busy) return;

    // Completing a project opens a simple form for its completion report.
    if (project.status === "active") {
      if (project.start_date > today()) {
        setError(
          "A project cannot be completed before its start date.",
        );
        return;
      }

      setError("");
      setSuccess("");
      setCompletionTarget(project);
      setCompletionDraft(project.completion_details ?? "");
      return;
    }

    // Reopening a project does not erase its previously saved completion
    // details. They remain available if the project is completed again.
    const confirmed = window.confirm(
      `Reopen "${project.name}"?`,
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateProjectStatus(
        project.id,
        "active",
        null,
      );

      replaceProject(result);
      setSuccess("Project reopened successfully.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function confirmProjectCompletion() {
    if (!completionTarget || busy) return;

    const details = completionDraft.trim();

    if (details.length < 5) {
      setError(
        "Please add a short completion report (at least 5 characters).",
      );
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateProjectStatus(
        completionTarget.id,
        "completed",
        today(),
        details,
      );

      replaceProject(result);
      setCompletionTarget(null);
      setCompletionDraft("");
      setSuccess("Project completed and details saved successfully.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function cancelProjectCompletion() {
    if (busy) return;
    setCompletionTarget(null);
    setCompletionDraft("");
    setError("");
  }

  async function changeVisibility(project: Project) {
    if (busy) return;

    const nextVisibility = !project.is_public;

    const confirmed = window.confirm(
      nextVisibility
        ? `Publish "${project.name}" on the public website?`
        : `Unpublish "${project.name}"?`,
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateProjectVisibility(
        project.id,
        nextVisibility,
      );

      replaceProject(result);

      setSuccess(
        nextVisibility
          ? "Project published successfully."
          : "Project unpublished successfully.",
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // FILTERS AND SUMMARY
  // =========================================

  const activeCount = projects.filter(
    (item) => item.status === "active",
  ).length;

  const completedCount = projects.filter(
    (item) => item.status === "completed",
  ).length;

  const publicCount = projects.filter(
    (item) => item.is_public,
  ).length;

  const filteredProjects = projects.filter((item) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      (item.completion_details ?? "").toLowerCase().includes(query) ||
      CATEGORIES[item.category]
        .toLowerCase()
        .includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* Page heading */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">
              Organization Management
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Projects
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Manage community development activities.
            </p>
          </div>

          <button
            type="button"
            disabled={busy || loading || !!loadError || showForm || !!completionTarget}
            onClick={openCreateForm}
            className={`${primaryButton} w-full sm:w-auto`}
          >
            + New Project
          </button>
        </header>

        {/* Messages */}

        {(error || loadError) && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error || loadError}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        {/* Summary cards */}

        {!loading && !loadError && (
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                title: "Total Projects",
                value: projects.length,
                color: "text-foreground",
              },
              {
                title: "Active",
                value: activeCount,
                color: "text-green-700",
              },
              {
                title: "Completed",
                value: completedCount,
                color: "text-primary",
              },
              {
                title: "Published",
                value: publicCount,
                color: "text-foreground",
              },
            ].map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5"
              >
                <p className="text-sm text-muted-foreground">
                  {item.title}
                </p>

                <p className={`mt-3 text-3xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </article>
            ))}
          </section>
        )}

        {/* Create / Edit form */}

        {showForm && (
          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">

            <h2 className="text-xl font-bold">
              {editingId
                ? "Edit Project"
                : "Create New Project"}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Enter the details of the organization activity.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2"
            >
              <div className="sm:col-span-2">
                <label
                  htmlFor="project-name"
                  className="mb-2 block text-sm font-semibold"
                >
                  Project Name
                </label>

                <input
                  id="project-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="Enter project name"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="project-description"
                  className="mb-2 block text-sm font-semibold"
                >
                  Description
                </label>

                <textarea
                  id="project-description"
                  required
                  minLength={5}
                  maxLength={3000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    updateField(
                      "description",
                      event.target.value,
                    )
                  }
                  placeholder="Describe the project..."
                  className={inputClass}
                />
              </div>

              {form.status === "completed" && (
                <div className="sm:col-span-2">
                  <label
                    htmlFor="project-completion-details"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Completion Details
                  </label>

                  <textarea
                    id="project-completion-details"
                    rows={5}
                    maxLength={5000}
                    minLength={5}
                    value={form.completion_details ?? ""}
                    onChange={(event) =>
                      updateField(
                        "completion_details",
                        event.target.value || null,
                      )
                    }
                    placeholder="Describe what was completed and the outcome for the community..."
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-muted-foreground">
                    This information will be shown publicly when the project is published.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="project-category"
                  className="mb-2 block text-sm font-semibold"
                >
                  Category
                </label>

                <select
                  id="project-category"
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value as ProjectCategory,
                    )
                  }
                  className={inputClass}
                >
                  {Object.entries(CATEGORIES).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="project-status"
                  className="mb-2 block text-sm font-semibold"
                >
                  Status
                </label>

                <select
                  id="project-status"
                  value={form.status}
                  onChange={(event) =>
                    updateField(
                      "status",
                      event.target.value as ProjectStatus,
                    )
                  }
                  className={inputClass}
                >
                  <option value="active">Active</option>

                  <option value="completed">
                    Completed
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="project-start"
                  className="mb-2 block text-sm font-semibold"
                >
                  Start Date
                </label>

                <input
                  id="project-start"
                  type="date"
                  required
                  value={form.start_date}
                  onChange={(event) =>
                    updateField(
                      "start_date",
                      event.target.value,
                    )
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="project-end"
                  className="mb-2 block text-sm font-semibold"
                >
                  End Date
                </label>

                <input
                  id="project-end"
                  type="date"
                  min={form.start_date}
                  required={form.status === "completed"}
                  value={form.end_date ?? ""}
                  onChange={(event) =>
                    updateField(
                      "end_date",
                      event.target.value || null,
                    )
                  }
                  className={inputClass}
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.is_public}
                  onChange={(event) =>
                    updateField(
                      "is_public",
                      event.target.checked,
                    )
                  }
                  className="mt-1 h-5 w-5 accent-primary"
                />

                <div>
                  <p className="text-sm font-semibold">
                    Publish on public website
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Only enable this when the project is ready
                    for public viewing.
                  </p>
                </div>
              </label>

              <div className="flex flex-wrap gap-3 sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className={`${primaryButton} flex-1 sm:flex-none`}
                >
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Project"}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={closeForm}
                  className={`${secondaryButton} flex-1 sm:flex-none`}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Complete project dialog */}

        {completionTarget && (
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="completion-dialog-title"
            className="rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2
              id="completion-dialog-title"
              className="text-xl font-bold"
            >
              Complete Project
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              You are marking &quot;{completionTarget.name}&quot; as completed.
              Add a short note explaining what was done.
            </p>

            <label
              htmlFor="completion-report"
              className="mb-2 mt-5 block text-sm font-semibold"
            >
              Completion Details
            </label>

            <textarea
              id="completion-report"
              rows={5}
              minLength={5}
              maxLength={5000}
              required
              autoFocus
              value={completionDraft}
              onChange={(event) =>
                setCompletionDraft(event.target.value)
              }
              placeholder="For example: The mosque renovation work has been completed, including the roof repair and interior improvements."
              className={inputClass}
            />

            <p className="mt-2 text-xs text-muted-foreground">
              This note will appear on the public website if the project is published.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy || completionDraft.trim().length < 5}
                onClick={confirmProjectCompletion}
                className={primaryButton}
              >
                {busy ? "Saving..." : "Save and Complete"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={cancelProjectCompletion}
                className={secondaryButton}
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        {/* Filters */}

        <section className="flex flex-wrap gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
          <input
            type="search"
            aria-label="Search projects"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search projects..."
            className={`${inputClass} sm:flex-1`}
          />

          <select
            aria-label="Filter project status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as "all" | ProjectStatus,
              )
            }
            className={`${inputClass} sm:w-auto`}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>

          <button
            type="button"
            disabled={loading || busy}
            onClick={refreshProjects}
            className={`${secondaryButton} w-full sm:w-auto`}
          >
            Refresh
          </button>
        </section>

        {/* Project cards */}

        {loading ? (
          <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
            Loading projects...
          </div>
        ) : loadError ? null : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white p-10 text-center">
            <h3 className="font-bold">
              No projects found
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              Create a project or change your search filters.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="flex min-w-0 flex-col rounded-2xl border border-border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-primary">
                      {CATEGORIES[project.category]}
                    </p>

                    <h2 className="mt-2 break-words text-lg font-bold">
                      {project.name}
                    </h2>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      project.status === "active"
                        ? "bg-green-50 text-green-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {project.status === "active"
                      ? "Active"
                      : "Completed"}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">
                  {project.description}
                </p>

                {project.status === "completed" &&
                  project.completion_details && (
                    <div className="mt-4 rounded-xl border border-border bg-background p-4">
                      <p className="text-sm font-semibold">
                        Completion Details
                      </p>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">
                        {project.completion_details}
                      </p>
                    </div>
                  )}

                <div className="my-5 grid grid-cols-2 gap-3 rounded-xl bg-background p-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Start Date
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(project.start_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      End Date
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(project.end_date)}
                    </p>
                  </div>
                </div>

                <div className="mb-5 flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      project.is_public
                        ? "bg-green-600"
                        : "bg-slate-400"
                    }`}
                  />

                  <p className="text-sm text-muted-foreground">
                    {project.is_public
                      ? "Published on public website"
                      : "Private project"}
                  </p>
                </div>

                <div className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-4">
                  <button
                    type="button"
                    disabled={busy || showForm}
                    onClick={() => openEditForm(project)}
                    className={secondaryButton}
                  >
                    Edit Project
                  </button>

                  <button
                    type="button"
                    disabled={busy || showForm}
                    onClick={() => changeStatus(project)}
                    className={secondaryButton}
                  >
                    {project.status === "active"
                      ? "Complete"
                      : "Reopen"}
                  </button>

                  <button
                    type="button"
                    disabled={busy || showForm}
                    onClick={() => changeVisibility(project)}
                    className={`col-span-2 ${
                      project.is_public
                        ? secondaryButton
                        : primaryButton
                    }`}
                  >
                    {project.is_public
                      ? "Unpublish Project"
                      : "Publish Project"}
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
