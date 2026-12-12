import { useState } from "react";

export function HomePage() {
  const [counter, setCounter] = useState(0);
  return (
    <div>
      <h2>Home Page</h2>
      <p>
        Contatore attuale: <strong>{counter}</strong>
      </p>
      <button
        data-ai-id="btn-increment"
        data-ai-label="Pulsante incrementa contatore"
        onClick={() => setCounter((c) => c + 1)}
      >
        Incrementa (+1)
      </button>
    </div>
  );
}
