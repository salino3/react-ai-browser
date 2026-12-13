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

// 1. Reads the "map" of interactive elements currently present on the page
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

// 2. Asks the LLM which actions to execute on the UI
export async function askAiForPlan(
  userCommand: string,
  currentPath: string,
): Promise<AgentPlan> {
  const uiElements = scanInteractiveElements();

  const systemPrompt = `You are an AI agent that directly controls a React web application on behalf of the user.
The user gives you a goal in natural language. You must return EXCLUSIVELY a valid JSON object with the steps to execute on the elements currently visible on the page.

Current page (URL): ${currentPath}
Interactive elements currently visible on the page:
${JSON.stringify(uiElements, null, 2)}

Required JSON format:
{
  "thought": "brief explanation of what you are doing",
  "actions": [
    { "type": "click", "targetId": "element_id", "reason": "why you are clicking" },
    { "type": "type", "targetId": "input_id", "value": "text to type", "reason": "why you are typing" }
  ]
}

Rules:
- Use ONLY "targetId" values present in the list of visible elements.
- If the user asks to go to another page AND then do something there (e.g. fill out a form), start by clicking the corresponding navbar link: after the page change, the system will automatically call you again to finish the rest!
- Respond ONLY with raw JSON, without markdown.`;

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
    throw new Error(`LLM API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "{}";

  return validatePlan(
    JSON.parse(content),
    new Set(uiElements.map((element) => element.id)),
  );
}

// 3. Physically executes actions on the React DOM (including controlled inputs and React Router Links)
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

  // Visually highlight the element the AI is interacting with
  onHighlight?.(action.targetId);
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  await new Promise((r) => setTimeout(r, 450));

  if (action.type === "click") {
    el.click();
  } else if (action.type === "type" && action.value !== undefined) {
    // Native setter required so React 19 detects the state change in onChange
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
