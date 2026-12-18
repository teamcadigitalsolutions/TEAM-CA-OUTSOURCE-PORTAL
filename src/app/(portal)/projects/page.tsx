"use client";

import { useEffect, useState } from "react";
import { useOrganization } from "@clerk/nextjs";
import { Plus, CheckCircle2, Clock } from "lucide-react";

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  priority: string;
  client_name: string | null;
  due_date: string | null;
}

interface Task {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
}

export default function ProjectsPage() {
  const { membership } = useOrganization();
  const canEdit =
    membership?.role === "org:admin" || membership?.role === "org:employee";

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    const [pRes, tRes] = await Promise.all([
      fetch("/api/projects"),
      fetch("/api/tasks"),
    ]);
    if (pRes.ok) {
      const pJson = (await pRes.json()) as { projects: Project[] };
      setProjects(pJson.projects);
      if (pJson.projects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(pJson.projects[0].id);
      }
    }
    if (tRes.ok) {
      const tJson = (await tRes.json()) as { tasks: Task[] };
      setTasks(tJson.tasks);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: projectName,
        description: projectDesc || null,
      }),
    });
    if (!res.ok) {
      const b = (await res.json().catch(() => ({}))) as { error?: string };
      setError(b.error || "Failed to create project");
      return;
    }
    setProjectName("");
    setProjectDesc("");
    await loadAll();
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: selectedProjectId,
        title: taskTitle,
      }),
    });
    if (!res.ok) {
      const b = (await res.json().catch(() => ({}))) as { error?: string };
      setError(b.error || "Failed to create task");
      return;
    }
    setTaskTitle("");
    await loadAll();
  }

  async function toggleTaskStatus(task: Task) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAll();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Projects &amp; Tasks</h1>
        <p className="text-sm text-slate-600">
          Organization-scoped project tracking and task execution.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {canEdit && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={createProject}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
          >
            <h2 className="font-semibold text-slate-900">New Project</h2>
            <input
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Project name"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b78d0] px-4 py-2 text-sm font-medium text-white hover:bg-[#004d8a]"
            >
              <Plus className="h-4 w-4" /> Create Project
            </button>
          </form>

          <form
            onSubmit={createTask}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
          >
            <h2 className="font-semibold text-slate-900">New Task</h2>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task title"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!selectedProjectId}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b78d0] px-4 py-2 text-sm font-medium text-white hover:bg-[#004d8a] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Add Task
            </button>
          </form>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 font-semibold text-slate-900">
            Projects ({projects.length})
          </h2>
          <div className="space-y-3">
            {projects.length === 0 ? (
              <p className="text-sm text-slate-500">No projects yet.</p>
            ) : (
              projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">{p.name}</h3>
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                      {p.status}
                    </span>
                  </div>
                  {p.description && (
                    <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 font-semibold text-slate-900">
            Tasks ({tasks.length})
          </h2>
          <div className="space-y-2.5">
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500">No tasks yet.</p>
            ) : (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        t.status === "done"
                          ? "line-through text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="text-xs text-slate-500">{t.project_name}</p>
                  </div>
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {t.status === "done" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      {t.status}
                    </button>
                  ) : (
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {t.status}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
