import React, { useState, useEffect } from "react";

export default function Students() {
  const API = "/api/students"; // Spring Boot REST API
  const GRAPHQL_URL = "http://localhost:8001/graphql"; // Django GraphQL
  
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [universities, setUniversities] = useState([]);
  
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [universityId, setUniversityId] = useState("1");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState("name");
  const [filterCourse, setFilterCourse] = useState("");
  const [loading, setLoading] = useState(false);

  // ========== GRAPHQL FUNCTIONS ==========
  const fetchGraphQL = async (query) => {
    try {
      const res = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      const data = await res.json();
      
      if (data.errors) {
        console.error("GraphQL errors:", data.errors);
        return null;
      }
      
      return data.data;
    } catch (err) {
      console.error("GraphQL connection error:", err);
      return null;
    }
  };

  // Load enrollments from GraphQL
  const loadEnrollments = async () => {
    const query = `
      query {
        allEnrollments {
          student {
            id
            firstName
            lastName
            email
            universityName
          }
          course {
            id
            name
            instructor
            category
            schedule
          }
        }
      }
    `;
    
    const data = await fetchGraphQL(query);
    if (data && data.allEnrollments) {
      console.log("✅ Enrollments loaded:", data.allEnrollments.length);
      setEnrollments(data.allEnrollments);
    } else {
      console.log("No enrollments found");
    }
  };

  // Load courses from GraphQL
  const loadCourses = async () => {
    const query = `
      query {
        courses {
          id
          name
          instructor
          category
          schedule
        }
      }
    `;
    
    const data = await fetchGraphQL(query);
    if (data && data.courses) {
      console.log("✅ Courses loaded:", data.courses.length);
      setAllCourses(data.courses);
    } else {
      console.log("No courses found");
    }
  };

  // ========== LOAD ALL DATA ==========
  const loadAllData = async () => {
    setLoading(true);
    console.log("Loading all data...");
    
    try {
      // 1. Load students from Spring Boot
      const studentsRes = await fetch(API);
      if (!studentsRes.ok) throw new Error(`HTTP ${studentsRes.status}`);
      const studentsData = await studentsRes.json();
      const studentsArray = Array.isArray(studentsData) ? studentsData : [];
      setStudents(studentsArray);
      console.log("Students loaded:", studentsArray.length);
      
      // 2. Load GraphQL data
      await loadEnrollments();
      await loadCourses();
      
      // 3. Load universities
      try {
        const univRes = await fetch("/api/universities");
        const univData = await univRes.json();
        setUniversities(Array.isArray(univData) ? univData : []);
        console.log("Universities loaded:", universities.length);
      } catch (univErr) {
        console.log("Universities endpoint not available");
      }
      
    } catch (err) {
      console.error("Failed to load data:", err);
      // Fallback
      try {
        const res = await fetch("http://localhost:9090/api/students");
        const data = await res.json();
        setStudents(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Fallback also failed");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // ========== HELPER FUNCTIONS ==========
  // Get courses for a specific student
  const getStudentCourses = (studentId) => {
    if (!enrollments.length) return [];
    
    return enrollments
      .filter(enrollment => enrollment.student.id === studentId.toString())
      .map(enrollment => enrollment.course);
  };

  // Get university name
  const getUniversityName = (id) => {
    const univ = universities.find(u => u.id === id);
    return univ ? univ.name : `University #${id}`;
  };

  // Filter students based on search
  const filteredStudents = students.filter((s) => {
    if (!searchTerm.trim() && !filterCourse) return true;
    
    let matchesSearch = true;
    let matchesCourse = true;
    
    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      switch(searchType) {
        case "name":
          matchesSearch = (
            s.firstName?.toLowerCase().includes(term) ||
            s.lastName?.toLowerCase().includes(term) ||
            `${s.firstName} ${s.lastName}`.toLowerCase().includes(term)
          );
          break;
        case "id":
          matchesSearch = s.id?.toString().includes(term);
          break;
        case "university":
          matchesSearch = s.universityName?.toLowerCase().includes(term) ||
                         getUniversityName(s.universityId)?.toLowerCase().includes(term);
          break;
        default:
          matchesSearch = true;
      }
    }
    
    // Course filter
    if (filterCourse) {
      const studentCourses = getStudentCourses(s.id);
      matchesCourse = studentCourses.some(course => 
        course.id.toString() === filterCourse || 
        course.name.toLowerCase().includes(filterCourse.toLowerCase())
      );
    }
    
    return matchesSearch && matchesCourse;
  });

  // ========== CRUD OPERATIONS ==========
  // Add student
  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          universityId: Number(universityId) || 1,
        }),
      });

      if (res.ok) {
        alert("Student added successfully!");
        setFirstName("");
        setLastName("");
        setEmail("");
        setUniversityId("1");
        await loadAllData(); // Refresh
      } else {
        const error = await res.text();
        alert(`Failed to add: ${res.status} - ${error}`);
      }
    } catch (err) {
      alert("Network error. Check if backend is running.");
      console.error(err);
    }
  };

  // Delete student
  const handleDelete = async (studentId) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;
    try {
      const response = await fetch(`${API}/${studentId}`, { method: "DELETE" });
      if (response.ok) {
        alert("Student deleted successfully!");
        await loadAllData(); // Refresh
      } else {
        const errorText = await response.text();
        alert(`Delete failed: ${response.status}\n${errorText}`);
      }
    } catch (err) {
      alert("Cannot reach backend.");
      console.error(err);
    }
  };

  // ========== RENDER FUNCTIONS ==========
  const renderCourseBadges = (studentId) => {
    const courses = getStudentCourses(studentId);
    
    if (courses.length === 0) {
      return <span className="text-muted">No courses</span>;
    }
    
    return (
      <div className="d-flex flex-wrap gap-1">
        {courses.map(course => (
          <span 
            key={course.id} 
            className="badge bg-success"
            title={`${course.instructor} | ${course.category} | ${course.schedule}`}
          >
            {course.name}
            <small className="ms-1">({course.category})</small>
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="container mt-4">
      <h2>Students Management <small className="text-muted">(GraphQL Integrated)</small></h2>

      {/* Status Panel */}
      <div className={`alert ${enrollments.length > 0 ? 'alert-success' : 'alert-info'} mb-3`}>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <strong>System Status:</strong>
            <div className="mt-1">
              <small>
                <span className="badge bg-secondary me-2">Students: {students.length}</span>
                <span className="badge bg-primary me-2">Enrollments: {enrollments.length}</span>
                <span className="badge bg-info">Courses: {allCourses.length}</span>
              </small>
            </div>
          </div>
          <button 
            className="btn btn-sm btn-outline-dark"
            onClick={loadAllData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh Data"}
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card mb-4">
        <div className="card-header">
          <h5>Search & Filter</h5>
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search students..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setSearchTerm("")}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            
            <div className="col-md-3">
              <select
                className="form-select"
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
              >
                <option value="name">By Name</option>
                <option value="id">By ID</option>
                <option value="university">By University</option>
              </select>
            </div>
            
            <div className="col-md-3">
              <select
                className="form-select"
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
              >
                <option value="">All Courses</option>
                {allCourses.map(course => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="col-md-1">
              <button
                className="btn btn-outline-secondary w-100"
                onClick={() => {
                  setSearchTerm("");
                  setFilterCourse("");
                }}
                title="Reset filters"
              >
                Reset
              </button>
            </div>
          </div>
          
          {(searchTerm || filterCourse) && (
            <div className="mt-2">
              <small className="text-muted">
                Showing {filteredStudents.length} of {students.length} students
                {searchTerm && ` • Searching: "${searchTerm}"`}
                {filterCourse && ` • Course filtered`}
              </small>
            </div>
          )}
        </div>
      </div>

      {/* Students Table */}
      <div className="card mb-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-0">Students List</h5>
            <small className="text-muted">
              {filteredStudents.length} students displayed
            </small>
          </div>
          <div>
            <button 
              className="btn btn-sm btn-outline-primary"
              onClick={() => loadAllData()}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1"></span>
                  Loading...
                </>
              ) : (
                "Refresh"
              )}
            </button>
          </div>
        </div>
        
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-2">Loading students and courses...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="alert alert-warning m-3">
              {searchTerm || filterCourse 
                ? "No students match your search criteria." 
                : "No students found. Make sure backend services are running."
              }
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th width="5%">ID</th>
                    <th width="15%">Name</th>
                    <th width="20%">Email</th>
                    <th width="15%">University</th>
                    <th width="30%">Courses (from GraphQL)</th>
                    <th width="15%">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id}>
                      <td>
                        <span className="badge bg-secondary">#{student.id}</span>
                      </td>
                      <td>
                        <strong>{student.firstName} {student.lastName}</strong>
                      </td>
                      <td>
                        <a href={`mailto:${student.email}`} className="text-decoration-none">
                          {student.email}
                        </a>
                      </td>
                      <td>
                        <span className="badge bg-primary">
                          {student.universityName || getUniversityName(student.universityId)}
                        </span>
                      </td>
                      <td>
                        {renderCourseBadges(student.id)}
                        <div className="mt-1">
                          <small className="text-muted">
                            {getStudentCourses(student.id).length} courses enrolled
                          </small>
                        </div>
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(student.id)}
                          title="Delete student"
                        >
                          <i className="bi bi-trash"></i> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Student Form */}
      <div className="card">
        <div className="card-header">
          <h5>Add New Student</h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleAdd}>
            <div className="row g-3">
              <div className="col-md">
                <input
                  className="form-control"
                  placeholder="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="col-md">
                <input
                  className="form-control"
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <div className="col-md">
                <input
                  type="email"
                  className="form-control"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="col-md">
                <select
                  className="form-select"
                  value={universityId}
                  onChange={(e) => setUniversityId(e.target.value)}
                >
                  <option value="">Select University</option>
                  <option value="1">Université Constantine 2</option>
                  <option value="2">Université d'Alger</option>
                  {universities.map(univ => (
                    <option key={univ.id} value={univ.id}>
                      {univ.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-auto">
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={loading}
                >
                  <i className="bi bi-plus-circle"></i> Add Student
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* GraphQL Debug Info */}
      <div className="card mt-3">
        <div className="card-header">
          <h6>GraphQL Information</h6>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-6">
              <h6>Connection Status</h6>
              <ul className="list-unstyled">
                <li>
                  <span className={`badge bg-${enrollments.length > 0 ? 'success' : 'warning'}`}>
                    ●
                  </span> GraphQL: {enrollments.length > 0 ? 'Connected' : 'No Data'}
                </li>
                <li>
                  <span className="badge bg-success">●</span> REST API: {students.length} students
                </li>
                <li>
                  <span className="badge bg-info">●</span> URL: <code>{GRAPHQL_URL}</code>
                </li>
              </ul>
            </div>
            <div className="col-md-6">
              <h6>Sample Data</h6>
              <small className="text-muted">
                Showing {Math.min(2, enrollments.length)} of {enrollments.length} enrollments:
                <ul className="mt-1">
                  {enrollments.slice(0, 2).map((e, i) => (
                    <li key={i}>
                      <strong>{e.student.firstName}</strong> → {e.course.name} ({e.course.category})
                    </li>
                  ))}
                </ul>
              </small>
            </div>
          </div>
          
          <div className="mt-3">
            <button 
              className="btn btn-sm btn-outline-info"
              onClick={async () => {
                const query = `{ 
                  allEnrollments { 
                    student { 
                      firstName 
                      lastName 
                    } 
                    course { 
                      name 
                    } 
                  } 
                }`;
                const data = await fetchGraphQL(query);
                alert(`GraphQL has ${data?.allEnrollments?.length || 0} enrollments`);
              }}
            >
              Test GraphQL Connection
            </button>
            
            <button 
              className="btn btn-sm btn-outline-warning ms-2"
              onClick={() => {
                console.log("Current enrollments:", enrollments);
                console.log("Current students:", students);
                console.log("Current courses:", allCourses);
              }}
            >
              Debug Console
            </button>
          </div>
        </div>
      </div>

      {/* Add Bootstrap Icons */}
      <link 
        rel="stylesheet" 
        href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css"
      />
    </div>
  );
}