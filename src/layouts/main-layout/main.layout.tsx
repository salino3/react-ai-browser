import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  askAiForPlan,
  executeUiAction,
  searchWeb,
  type SearchResult,
} from "../../ai";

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

interface PendingRoundsSearches {
  command: string;
  searchResults: SearchResult[];
  hasSearched: boolean;
  history: string[];
}

interface Props {
  children: React.ReactNode;
}

function MainLayout({ children }: Props) {
  const location = useLocation();
  const [command, setCommand] = useState<string>("");
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // A task that used all 5 rounds and is not finished yet.
  const [pending, setPending] = useState<PendingRoundsSearches | null>(null);

  // Multi-step loop: maximum 5 rounds, then ask the user to continue.
  async function runAgent(
    taskCommand: string,
    initialSearchResults: SearchResult[] = [],
    initialHasSearched = false,
    initialHistory: string[] = [],
  ) {
    if (busy) return;

    setBusy(true);
    setPending(null);

    let searchResults = initialSearchResults;
    let hasSearched = initialHasSearched;
    const history = [...initialHistory];

    try {
      let currentPath = window.location.pathname;
      let finished = false;
      let estimatedRemainingRounds = 1;

      // Maximum 5 rounds (search -> click navbar -> fill in the form)
      for (let round = 0; round < 5; round++) {
        const plan = await askAiForPlan(
          taskCommand,
          currentPath,
          searchResults,
          history,
        );
        estimatedRemainingRounds = Math.max(1, plan.estimatedRemainingRounds);
        setLog((prev: string[]) => [...prev, `AI: ${plan.thought}`]);

        if (!plan.actions || plan.actions.length === 0) {
          finished = true;
          break;
        }

        let routeChanged = false;
        let searchPerformed = false;
        for (const action of plan.actions) {
          setLog((prev: string[]) => [
            ...prev,
            action.type === "search"
              ? `→ SEARCH "${action.query}"`
              : `→ ${action.type.toUpperCase()} on [${action.targetId}] ${action.value ? `("${action.value}")` : ""}`,
          ]);

          if (action.type === "search") {
            if (hasSearched || !action.query) {
              setLog((prev: string[]) => [
                ...prev,
                "Search skipped: only one web search per command.",
              ]);
              break;
            }

            searchResults = await searchWeb(action.query);
            hasSearched = true;
            history.push(`Searched the web for "${action.query}"`);
            searchPerformed = true;
            setLog((prev: string[]) => [
              ...prev,
              `Found ${searchResults.length} web result(s).`,
              ...searchResults
                .slice(0, 3)
                .map((result) => `Source: ${result.title} - ${result.link}`),
            ]);
            break;
          }

          await executeUiAction(action, setHighlightedId);
          history.push(
            action.type === "type"
              ? `Typed "${action.value ?? ""}" in [${action.targetId}]`
              : `${action.type} on [${action.targetId}]`,
          );

          if (window.location.pathname !== currentPath) {
            currentPath = window.location.pathname;
            routeChanged = true;
            // Wait for React to mount the new page before scanning new elements
            await new Promise((r) => setTimeout(r, 200));
            break;
          }
        }

        // Finished only when the AI says done and no search or page
        // change is waiting for the next round.
        if (plan.done && !routeChanged && !searchPerformed) {
          finished = true;
          break;
        }
      }

      if (finished) {
        setLog((prev: string[]) => [...prev, "Task finished."]);
      } else {
        // 5 rounds used and the task is not finished: keep the command
        // and the search results so Continue does not start from zero.
        setPending({
          command: taskCommand,
          searchResults,
          hasSearched,
          history,
        });
        setCommand(taskCommand);
        setLog((prev: string[]) => [
          ...prev,
          `I need about ${estimatedRemainingRounds} more round(s) to finish this task. Press Continue to let me continue.`,
        ]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("429")) {
        setPending({
          command: taskCommand,
          searchResults,
          hasSearched,
          history,
        });
        setCommand(taskCommand);
        setLog((prev: string[]) => [
          ...prev,
          "Groq says: too many requests. Wait about one minute, then press Continue. Your search results are saved.",
        ]);
      } else {
        setLog((prev: string[]) => [...prev, `Error: ${msg}`]);
      }
    } finally {
      setBusy(false);
      setHighlightedId(null);
    }
  }

  //
  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    if (!command.trim() || busy) return;

    setLog([`Goal: "${command}"`]);
    await runAgent(command);
  }

  async function handleContinue() {
    if (!pending || busy) return;

    const task = pending;
    setLog((prev: string[]) => [...prev, "Continuing the task..."]);
    await runAgent(
      task.command,
      task.searchResults,
      task.hasSearched,
      task.history,
    );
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
          <textarea
            value={command}
            cols={40}
            rows={10}
            onChange={(e) => setCommand(e.target.value)}
            placeholder='Try: "Go to Contacts, type Lucas in the name, Hello everyone in the message and send"'
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 6,
              border: "1px solid #ccc",
            }}
          ></textarea>
          <button
            type="submit"
            disabled={busy}
            style={{
              padding: "10px 18px",
              cursor: "pointer",
              maxHeight: "40px",
            }}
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
            <details>
              <summary
                style={{
                  cursor: "pointer",
                  border: "solid 1px",
                  textAlign: "left",
                  paddingLeft: "5px",
                  borderRadius: "8px",
                }}
              >
                Details
              </summary>
              <p>
                {log.map((line, idx) => (
                  <span key={idx}>{line}</span>
                ))}
              </p>
            </details>
            {pending && !busy && (
              <button
                type="button"
                onClick={handleContinue}
                style={{
                  marginTop: 10,
                  padding: "8px 14px",
                  cursor: "pointer",
                }}
              >
                Continue task
              </button>
            )}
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

export default MainLayout;
