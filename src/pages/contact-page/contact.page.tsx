import { useState } from "react";

export function ContactPage() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div>
      <h2>Contatti</h2>
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          maxWidth: 320,
        }}
      >
        <input
          data-ai-id="input-contact-name"
          data-ai-label="Input Nome"
          placeholder="Il tuo nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          data-ai-id="input-contact-message"
          data-ai-label="Input Messaggio"
          placeholder="Scrivi il messaggio..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          type="submit"
          data-ai-id="btn-contact-submit"
          data-ai-label="Pulsante Invia Messaggio"
        >
          Invia Messaggio
        </button>
      </form>
      {sent && (
        <p style={{ color: "green", marginTop: 12 }}>
          Messaggio inviato da <strong>{name}</strong>: "{message}"
        </p>
      )}
    </div>
  );
}
