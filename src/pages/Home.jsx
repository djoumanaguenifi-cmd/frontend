import React from "react";

function Home() {
  return (
    <div className="container mt-5 text-center">
      <h1 className="text-primary">🎓 Welcome to Campus Manager</h1>
      <p className="lead mt-3">
        Manage your courses, students, and interact with the chatbot translator.
      </p>
      <img 
        src="https://via.placeholder.com/600x200.png?text=Campus+Management+System" 
        alt="Campus Banner" 
        className="img-fluid rounded shadow mt-4"
      />
    </div>
  );
}

export default Home;
