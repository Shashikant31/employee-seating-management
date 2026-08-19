import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import {
  Building2,
  Users,
  Armchair,
  Sparkles,
  Search,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertCircle,
  LayoutGrid,
  UserRound,
} from "lucide-react";

import "./styles.css";

// =========================
// API
// =========================

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// =========================
// App
// =========================

function App() {
  const [employees, setEmployees] = useState([]);
  const [seats, setSeats] = useState([]);

  const [prompt, setPrompt] = useState("Move Priya Sharma to A-12");

  const [search, setSearch] = useState("");

  const [message, setMessage] = useState(null);

  const [loading, setLoading] = useState(true);

  const [aiLoading, setAiLoading] = useState(false);

  // =========================
  // Load Employees + Seats
  // =========================

  const load = async () => {
    setLoading(true);

    try {
      const [employeeResponse, seatResponse] = await Promise.all([
        api.get("/employees"),
        api.get("/seats"),
      ]);

      // Make sure API response is an array

      const employeeData = Array.isArray(employeeResponse.data)
        ? employeeResponse.data
        : [];

      const seatData = Array.isArray(seatResponse.data)
        ? seatResponse.data
        : [];

      setEmployees(employeeData);

      setSeats(seatData);
    } catch (err) {
      console.error("API Error:", err);

      setEmployees([]);
      setSeats([]);

      setMessage({
        type: "error",
        text: err.response?.data?.message || "Could not load data.",
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // Load on Page Start
  // =========================

  useEffect(() => {
    load();
  }, []);

  // =========================
  // Search Employees
  // =========================

  const filtered = useMemo(() => {
    return employees.filter((employee) => {
      const text = `${employee.name || ""} ${employee.department || ""} ${
        employee.employeeId || ""
      }`.toLowerCase();

      return text.includes(search.toLowerCase());
    });
  }, [employees, search]);

  // =========================
  // Statistics
  // =========================

  const occupied = employees.filter((employee) => employee.seatId).length;

  const available = seats.length - occupied;

  const departments = new Set(employees.map((employee) => employee.department))
    .size;

  // =========================
  // AI Command
  // =========================

  const runAI = async (e) => {
    e.preventDefault();

    if (!prompt.trim()) {
      return;
    }

    setAiLoading(true);

    setMessage(null);

    try {
      const response = await api.post("/ai/seat-command", {
        prompt,
      });

      setMessage({
        type: "success",

        text: response.data.message,

        detail:
          response.data.source === "gemini"
            ? "Gemini AI"
            : "Smart fallback parser",
      });

      // Reload latest data

      await load();
    } catch (err) {
      console.error("AI Error:", err);

      setMessage({
        type: "error",

        text: err.response?.data?.message || "AI command failed.",
      });
    } finally {
      setAiLoading(false);
    }
  };

  // =========================
  // UI
  // =========================

  return (
    <div className="app">
      {/* ================= HEADER ================= */}

      <header className="topbar">
        <div className="brand">
          <div className="logo">
            <Building2 size={22} />
          </div>

          <div>
            <strong>SeatFlow</strong>

            <span>Employee Seating Management</span>
          </div>
        </div>

        <button className="refresh" onClick={load}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* ================= MAIN ================= */}

      <main className="container">
        {/* ================= HERO ================= */}

        <section className="hero">
          <div>
            <p className="eyebrow">ADMIN CONSOLE</p>

            <h1>Manage your office seating.</h1>

            <p>
              View seat assignments and use natural language to move employees
              instantly.
            </p>
          </div>

          <div className="hero-badge">
            <Sparkles size={17} />
            AI enabled
          </div>
        </section>

        {/* ================= STATS ================= */}

        <section className="stats">
          <Stat icon={<Users />} label="Employees" value={employees.length} />

          <Stat icon={<Armchair />} label="Occupied" value={occupied} />

          <Stat
            icon={<LayoutGrid />}
            label="Available"
            value={Math.max(available, 0)}
          />

          <Stat icon={<UserRound />} label="Departments" value={departments} />
        </section>

        {/* ================= AI ================= */}

        <section className="ai-card">
          <div className="ai-head">
            <div className="ai-icon">
              <Sparkles />
            </div>

            <div>
              <h2>AI Seating Assistant</h2>

              <p>Tell the assistant what seating change you want.</p>
            </div>
          </div>

          <form onSubmit={runAI} className="prompt-row">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Move Rahul Verma to B-08"
            />

            <button disabled={aiLoading}>
              {aiLoading ? (
                <RefreshCw className="spin" size={18} />
              ) : (
                <Send size={18} />
              )}

              {aiLoading ? "Processing..." : "Apply change"}
            </button>
          </form>

          {/* Examples */}

          <div className="examples">
            <span>Try:</span>

            <button
              type="button"
              onClick={() => setPrompt("Move Priya Sharma to A-12")}
            >
              Move Priya Sharma to A-12
            </button>

            <button
              type="button"
              onClick={() => setPrompt("Move Rahul Verma to B-08")}
            >
              Move Rahul Verma to B-08
            </button>

            <button
              type="button"
              onClick={() => setPrompt("Put Ananya Singh in C-04")}
            >
              Put Ananya Singh in C-04
            </button>
          </div>

          {/* Message */}

          {message && (
            <div className={`message ${message.type}`}>
              <span>
                {message.type === "success" ? (
                  <CheckCircle2 />
                ) : (
                  <AlertCircle />
                )}
              </span>

              <div>
                <strong>{message.text}</strong>

                {message.detail && <small>Processed by {message.detail}</small>}
              </div>
            </div>
          )}
        </section>

        {/* ================= EMPLOYEE TABLE ================= */}

        <section className="seating-card">
          <div className="section-head">
            <div>
              <h2>Employee seating</h2>

              <p>Current office allocation</p>
            </div>

            <div className="search">
              <Search size={17} />

              <input
                placeholder="Search employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Loading */}

          {loading ? (
            <div className="empty">Loading seating plan...</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>

                    <th>ID</th>

                    <th>Department</th>

                    <th>Seat</th>

                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((employee) => (
                    <tr key={employee._id}>
                      <td>
                        <div className="employee">
                          <div className="avatar">
                            {employee.name
                              ?.split(" ")
                              .map((x) => x[0])
                              .join("")
                              .slice(0, 2)}
                          </div>

                          <div>
                            <strong>{employee.name}</strong>

                            <small>{employee.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>{employee.employeeId}</td>

                      <td>
                        <span className="dept">{employee.department}</span>
                      </td>

                      <td>
                        <span className="seat">
                          {employee.seatId || "Unassigned"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status ${
                            employee.seatId ? "assigned" : "free"
                          }`}
                        >
                          {employee.seatId ? "Assigned" : "Available"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!filtered.length && (
                    <tr>
                      <td colSpan="5" className="empty">
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ================= FOOTER ================= */}

        <footer>
          SeatFlow • Take-Home Technical Assessment • React + Express + MongoDB
          + Gemini
        </footer>
      </main>
    </div>
  );
}

// =========================
// Stats Component
// =========================

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>

      <div>
        <span>{label}</span>

        <strong>{value}</strong>
      </div>
    </div>
  );
}

// =========================
// Render
// =========================

createRoot(document.getElementById("root")).render(<App />);
