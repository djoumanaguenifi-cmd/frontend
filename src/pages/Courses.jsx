import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { COURSE_REST } from "../config";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    axios.get(COURSE_REST)
      .then(res => { 
        setCourses(res.data); 
        setLoading(false); 
      })
      .catch(err => { 
        setError(err.message); 
        setLoading(false); 
      });
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return courses;
    const q = search.toLowerCase();
    return courses.filter(c =>
      (c.name || "").toLowerCase().includes(q) ||
      (c.instructor || "").toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q) ||
      (c.schedule || "").toLowerCase().includes(q)
    );
  }, [courses, search]);

  if (loading) return (
    <div className="container mt-4">
      <div className="alert alert-info">⏳ Loading courses…</div>
    </div>
  );

  if (error) return (
    <div className="container mt-4">
      <div className="alert alert-danger">❌ Error: {error}</div>
    </div>
  );

  return (
    <div className="container mt-4">
      <h2 className="text-primary mb-4">📚 Courses</h2>

      {/* Search bar */}
      <input
        className="form-control mb-3 shadow-sm"
        placeholder="Filter by name, instructor, category, or schedule…"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {/* Table of courses */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <table className="table table-striped table-hover">
            <thead className="table-dark">
              <tr>
                <th>Name</th>
                <th>Instructor</th>
                <th>Category</th>
                <th>Schedule</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.instructor || "—"}</td>
                  <td>{c.category || "—"}</td>
                  <td>{c.schedule || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add course form */}
      <AddCourseForm onAdded={course => setCourses(prev => [course, ...prev])} />
    </div>
  );
}

function AddCourseForm({ onAdded }) {
  const [name, setName] = useState("");
  const [instructor, setInstructor] = useState("");
  const [category, setCategory] = useState("");
  const [schedule, setSchedule] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = { name, instructor, category, schedule };
      const res = await axios.post(COURSE_REST, payload);
      onAdded(res.data);
      setName(""); 
      setInstructor("");
      setCategory("");
      setSchedule("");
      setError("");
    } catch (err) {
      setError(err.response?.data || err.message);
    }
  };

  return (
    <form onSubmit={submit} className="card p-3 shadow-sm">
      <h4 className="mb-3 text-success">➕ Add a new course</h4>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="mb-3">
        <input 
          className="form-control" 
          placeholder="Course name" 
          value={name} 
          onChange={e => setName(e.target.value)} 
        />
      </div>
      <div className="mb-3">
        <input 
          className="form-control" 
          placeholder="Instructor" 
          value={instructor} 
          onChange={e => setInstructor(e.target.value)} 
        />
      </div>
      <div className="mb-3">
        <input 
          className="form-control" 
          placeholder="Category" 
          value={category} 
          onChange={e => setCategory(e.target.value)} 
        />
      </div>
      <div className="mb-3">
        <input 
          className="form-control" 
          placeholder="Schedule (e.g. Mon-Wed 10AM)" 
          value={schedule} 
          onChange={e => setSchedule(e.target.value)} 
        />
      </div>
      <button className="btn btn-success" type="submit">Add Course</button>
    </form>
  );
}
