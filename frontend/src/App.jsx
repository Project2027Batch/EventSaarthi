import { useEffect, useState } from "react";

function App() {
  const [apiStatus, setApiStatus] = useState("Checking backend...");

  useEffect(() => {
    let active = true;

    fetch("/api/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Backend returned ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (active) setApiStatus(data.message);
      })
      .catch((error) => {
        if (active) {
          setApiStatus(
            error instanceof Error ? error.message : "Unable to contact backend",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="page">
      <section className="card">
        <p className="eyebrow">YOUR PROJECT STARTS HERE</p>
        <h1>Capstone</h1>
        <p className="description">
          A clean starting point for your React frontend and Node.js backend.
        </p>
        <div className="status">
          <span className="status-indicator" aria-hidden="true" />
          <span>{apiStatus}</span>
        </div>
      </section>
    </main>
  );
}

export default App;
