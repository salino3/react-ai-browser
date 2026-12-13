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
      <h2>Contact</h2>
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
          data-ai-label="Name input"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          data-ai-id="input-contact-message"
          data-ai-label="Message input"
          placeholder="Write your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          type="submit"
          data-ai-id="btn-contact-submit"
          data-ai-label="Send message button"
        >
          Send Message
        </button>
      </form>
      {sent && (
        <p style={{ color: "green", marginTop: 12 }}>
          Message sent by <strong>{name}</strong>: "{message}"
        </p>
      )}
    </div>
  );
}
