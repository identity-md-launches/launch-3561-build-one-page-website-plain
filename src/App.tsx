import { useState } from "react";

export function formatClicks(count: number): string {
  return count === 1 ? "1 click" : `${count} clicks`;
}

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main className="page">
      <h1 className="page-title">hello again</h1>
      <p className="page-text">This page has been changed once.</p>
      <div className="counter">
        <button type="button" className="button" onClick={() => setCount((n) => n + 1)}>
          count again
        </button>
        <p className="counter-value" role="status" aria-live="polite">
          {formatClicks(count)}
        </p>
      </div>
    </main>
  );
}
