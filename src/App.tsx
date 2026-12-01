import { useState } from "react";

export function formatClicks(count: number): string {
  return count === 1 ? "1 click" : `${count} clicks`;
}

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main className="page">
      <h1 className="page-title">hello</h1>
      <p className="page-text">
        This is placeholder text for a plain page. It will be replaced with real words later.
      </p>
      <div className="counter">
        <button type="button" className="button" onClick={() => setCount((n) => n + 1)}>
          Count a click
        </button>
        <p className="counter-value" role="status" aria-live="polite">
          {formatClicks(count)}
        </p>
      </div>
    </main>
  );
}
