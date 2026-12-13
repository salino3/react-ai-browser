import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { askAiForPlan, executeUiAction } from "../../ai/ui-agent";

interface RouteNav {
  path: string;
  title: string;
}

const routesApp: RouteNav[] = [
  {
    path: "/",
    title: "Home",
  },
  {
    path: "/products",
    title: "Products",
  },
  {
    path: "/contacts",
    title: "Contacts",
  },
];

interface Props {
  children: React.ReactNode;
}

export function MainLayout({ children }: Props) {
  const location = useLocation();
  const [command, setCommand] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Multi-step loop: if the AI changes page, wait for render and continue the goal!
  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    if (!command.trim() || busy) return;

    setBusy(true);
    setLog([`Goal: "${command}"`]);

    try {
      let currentPath = window.location.pathname;

      // Max 3 iterations (e.g., Step 1: click navbar -> Step 2: fill form on the new page)
      for (let round = 0; round < 3; round++) {
        const plan = await askAiForPlan(command, currentPath);
        setLog((prev: string[]) => [...prev, `AI: ${plan.thought}`]);

        if (!plan.actions || plan.actions.length === 0) break;

        let routeChanged = false;
        for (const action of plan.actions) {
          setLog((prev: string[]) => [
            ...prev,
            `→ ${action.type.toUpperCase()} on [${action.targetId}] ${action.value ? `("${action.value}")` : ""}`,
          ]);
          await executeUiAction(action, setHighlightedId);

          if (window.location.pathname !== currentPath) {
            currentPath = window.location.pathname;
            routeChanged = true;
            // Wait for React to mount the new page before scanning new elements
            await new Promise((r) => setTimeout(r, 200));
            break;
          }
        }

        // If the route didn't change, all actions for this view have been executed
        if (!routeChanged) break;
      }

      setCommand("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setLog((prev: string[]) => [...prev, `Error: ${msg}`]);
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
      {/* Visual style to highlight the active element controlled by the AI */}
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
        {routesApp.map((route: RouteNav) => (
          <Link
            key={route.path}
            to={route.path}
            data-ai-id={`nav-${route.path}`}
            data-ai-label={`Link Navbar ${route.title}`}
            style={{
              color: location.pathname === route.path ? "#39aad6" : "#fff",
            }}
          >
            {route.title}
          </Link>
        ))}
      </nav>

      {/* AI CONTROL BAR */}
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
            placeholder='Try: "Go to Contacts, type Lucas in the name, Hello everyone in the message and send"'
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
            {busy ? "AI working..." : "Run"}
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

      {/* PAGE CONTENT */}
      <main style={{ padding: 16, border: "1px solid #eee", borderRadius: 8 }}>
        {children}
      </main>
    </div>
  );
}
