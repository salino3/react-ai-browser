import { useState } from "react";

export function HomePage() {
  const [counter, setCounter] = useState(0);
  return (
    <div>
      <h2>Home Page</h2>
      <p>
        Current counter: <strong>{counter}</strong>
      </p>
      <button
        data-ai-id="btn-increment"
        data-ai-label="Increment counter button"
        onClick={() => setCounter((c) => c + 1)}
      >
        Increment (+1)
      </button>
    </div>
  );
}
