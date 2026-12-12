import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";
import { askAiForPlan, executeUiAction } from "./ai/ui-agent";

function HomePage() {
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

function ProductsPage() {
  const [search, setSearch] = useState("");
  const items = [
    "Laptop Pro",
    "Tastiera Meccanica",
    "Monitor 4K",
    "Mouse Wireless",
  ];
  const filtered = items.filter((i) =>
    i.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <h2>Prodotti</h2>
      <input
        data-ai-id="input-search-product"
        data-ai-label="Campo ricerca prodotti"
        placeholder="Cerca prodotto..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <ul>
        {filtered.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ContactPage() {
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

function MainLayout() {
  const location = useLocation();
  const [command, setCommand] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Ciclo multi-step: se l'AI cambia pagina, aspetta il render e continua l'obiettivo!
  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    if (!command.trim() || busy) return;

    setBusy(true);
    setLog([`Obiettivo: "${command}"`]);

    try {
      let currentPath = window.location.pathname;

      // Massimo 3 iterazioni (es. Step 1: clicca navbar -> Step 2: compila form sulla nuova pagina)
      for (let round = 0; round < 3; round++) {
        const plan = await askAiForPlan(command, currentPath);
        setLog((prev) => [...prev, `AI: ${plan.thought}`]);

        if (!plan.actions || plan.actions.length === 0) break;

        let routeChanged = false;
        for (const action of plan.actions) {
          setLog((prev) => [
            ...prev,
            `→ ${action.type.toUpperCase()} su [${action.targetId}] ${action.value ? `("${action.value}")` : ""}`,
          ]);
          await executeUiAction(action, setHighlightedId);

          if (window.location.pathname !== currentPath) {
            currentPath = window.location.pathname;
            routeChanged = true;
            // Attende che React monti la nuova pagina prima di scansionare i nuovi elementi
            await new Promise((r) => setTimeout(r, 200));
            break;
          }
        }

        // Se non ha cambiato pagina, ha già eseguito tutte le azioni disponibili su questa vista
        if (!routeChanged) break;
      }

      setCommand("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setLog((prev) => [...prev, `Errore: ${msg}`]);
    } finally {
      setBusy(false);
      setHighlightedId(null);
    }
  }

  return (
    <div
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 760,
        margin: "0 auto",
        padding: 20,
      }}
    >
      {/* Stile visivo per mostrare il "cursore" dell'AI sull'elemento attivo */}
      {highlightedId && (
        <style>{`
          [data-ai-id="${highlightedId}"] {
            outline: 3px solid #ff3b30 !important;
            box-shadow: 0 0 12px rgba(255, 59, 48, 0.6) !important;
            transition: all 0.2s ease;
          }
        `}</style>
      )}

      {/* NAVBAR */}
      <nav
        style={{
          display: "flex",
          gap: 16,
          padding: "12px 16px",
          background: "#111",
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        <Link
          to="/"
          data-ai-id="nav-home"
          data-ai-label="Link Navbar Home"
          style={{ color: "#fff" }}
        >
          Home
        </Link>
        <Link
          to="/prodotti"
          data-ai-id="nav-products"
          data-ai-label="Link Navbar Prodotti"
          style={{ color: "#fff" }}
        >
          Prodotti
        </Link>
        <Link
          to="/contatti"
          data-ai-id="nav-contact"
          data-ai-label="Link Navbar Contatti"
          style={{ color: "#fff" }}
        >
          Contatti
        </Link>
        <span style={{ marginLeft: "auto", color: "#888", fontSize: 13 }}>
          Pagina: {location.pathname}
        </span>
      </nav>

      {/* BARRA DI CONTROLLO AI */}
      <div
        style={{
          background: "#f4f6f8",
          padding: 16,
          borderRadius: 8,
          marginBottom: 24,
          border: "1px solid #ddd",
        }}
      >
        <form onSubmit={handleRunAgent} style={{ display: "flex", gap: 8 }}>
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder='Prova: "Vai su Contatti, scrivi Luca nel nome, Ciao a tutti nel messaggio e invia"'
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 6,
              border: "1px solid #ccc",
            }}
          />
          <button
            type="submit"
            disabled={busy}
            style={{ padding: "10px 18px", cursor: "pointer" }}
          >
            {busy ? "AI in azione..." : "Esegui"}
          </button>
        </form>

        {log.length > 0 && (
          <div
            style={{
              marginTop: 12,
              fontSize: 13,
              background: "#fff",
              padding: 10,
              borderRadius: 6,
            }}
          >
            {log.map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        )}
      </div>

      {/* CONTENUTO DELLE PAGINE */}
      <main style={{ padding: 16, border: "1px solid #eee", borderRadius: 8 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/prodotti" element={<ProductsPage />} />
          <Route path="/contatti" element={<ContactPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MainLayout />
    </BrowserRouter>
  );
}
