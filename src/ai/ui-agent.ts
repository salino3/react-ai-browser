export interface UiAction {
  type: "click" | "type" | "wait";
  targetId?: string;
  value?: string;
  reason?: string;
}

export interface AgentPlan {
  thought: string;
  actions: UiAction[];
}

// 1. Legge la "mappa" degli elementi interattivi attualmente presenti nella pagina
export function scanInteractiveElements() {
  const elements = document.querySelectorAll<HTMLElement>("[data-ai-id]");
  return Array.from(elements).map((el) => {
    const id = el.getAttribute("data-ai-id") || "";
    const tag = el.tagName.toLowerCase();
    const label =
      el.getAttribute("data-ai-label") ||
      (el as HTMLInputElement).placeholder ||
      el.innerText?.trim() ||
      id;

    return {
      id,
      tag,
      label,
      currentValue:
        tag === "input" || tag === "textarea"
          ? (el as HTMLInputElement).value
          : undefined,
    };
  });
}

// Check the AI plan before using it: no invented targetId values.
export function validatePlan(raw: unknown, validIds: Set<string>): AgentPlan {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid AI plan: it is not an object");
  }

  const plan = raw as { thought?: unknown; actions?: unknown };

  if (!Array.isArray(plan.actions)) {
    throw new Error("Invalid AI plan: actions is not an array");
  }

  const actions: UiAction[] = [];

  for (const item of plan.actions) {
    if (!item || typeof item !== "object") {
      console.warn("[ui-agent] Action removed, it is not an object:", item);
      continue;
    }

    const action = item as Record<string, unknown>;

    if (
      action.type !== "click" &&
      action.type !== "type" &&
      action.type !== "wait"
    ) {
      console.warn("[ui-agent] Action removed, unknown type:", action);
      continue;
    }

    if (
      action.type !== "wait" &&
      (typeof action.targetId !== "string" || !validIds.has(action.targetId))
    ) {
      console.warn(
        `[ui-agent] Action removed, unknown targetId: ${String(action.targetId)}`,
      );
      continue;
    }

    actions.push({
      type: action.type,
      targetId:
        typeof action.targetId === "string" ? action.targetId : undefined,
      value: typeof action.value === "string" ? action.value : undefined,
      reason: typeof action.reason === "string" ? action.reason : undefined,
    });
  }

  return {
    thought: typeof plan.thought === "string" ? plan.thought : "",
    actions,
  };
}

// 2. Chiede all'LLM quali azioni eseguire sulla UI
export async function askAiForPlan(
  userCommand: string,
  currentPath: string,
): Promise<AgentPlan> {
  const uiElements = scanInteractiveElements();

  const systemPrompt = `Sei un agente AI che controlla direttamente un'applicazione web React al posto dell'utente.
L'utente ti dà un obiettivo in linguaggio naturale. Tu devi restituire ESCLUSIVAMENTE un oggetto JSON valido con i passi da eseguire sugli elementi attualmente visibili nella pagina.

Pagina attuale (URL): ${currentPath}
Elementi interattivi visibili ora nella pagina:
${JSON.stringify(uiElements, null, 2)}

Formato JSON obbligatorio:
{
  "thought": "breve spiegazione di cosa stai facendo",
  "actions": [
    { "type": "click", "targetId": "id_elemento", "reason": "perché clicchi" },
    { "type": "type", "targetId": "id_input", "value": "testo da scrivere", "reason": "perché scrivi" }
  ]
}

Regole:
- Usa SOLO i "targetId" presenti nella lista degli elementi visibili.
- Se l'utente chiede di andare su un'altra pagina E poi fare qualcosa lì (es. compilare un form), inizia cliccando il link della navbar corrispondente: dopo il cambio pagina il sistema ti richiamerà automaticamente per completare il resto!
- Rispondi SOLO con JSON puro, senza markdown.`;

  const baseUrl = import.meta.env.VITE_AI_BASE_URL;
  const apiKey = import.meta.env.VITE_AI_API_KEY;
  const model = import.meta.env.VITE_AI_MODEL;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userCommand },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Errore API LLM (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "{}";

  return validatePlan(
    JSON.parse(content),
    new Set(uiElements.map((element) => element.id)),
  );
}

// 3. Esegue fisicamente le azioni sul DOM React (inclusi input controllati e React Router Link)
export async function executeUiAction(
  action: UiAction,
  onHighlight?: (id: string | null) => void,
) {
  if (!action.targetId) return;
  const el = document.querySelector<HTMLElement>(
    `[data-ai-id="${action.targetId}"]`,
  );
  if (!el) {
    console.warn(`[ui-agent] Element not found: ${action.targetId}`);
    return;
  }

  // Evidenzia visivamente l'elemento che l'AI sta usando
  onHighlight?.(action.targetId);
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  await new Promise((r) => setTimeout(r, 450));

  if (action.type === "click") {
    el.click();
  } else if (action.type === "type" && action.value !== undefined) {
    // Setter nativo necessario affinché React 19 rilevi il cambio di stato nell'onChange
    const input = el as HTMLInputElement | HTMLTextAreaElement;
    const prototype = Object.getPrototypeOf(input);
    const nativeValueSetter = Object.getOwnPropertyDescriptor(
      prototype,
      "value",
    )?.set;

    nativeValueSetter?.call(input, action.value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  await new Promise((r) => setTimeout(r, 450));
  onHighlight?.(null);
}
