# React AI Browser Agent

A prototype built with **React 19**, **TypeScript**, and **Vite** that allows an LLM (via the **Groq API**) to navigate and interact autonomously with the web interface on behalf of the user (clicking links in the navbar, filling in forms, and sending messages through natural-language commands).

---

## Main Features

- **Autonomous multi-step navigation:** The AI reads the interactive elements present on the page (`[data-ai-id]`), plans the actions, and automatically moves between React Router routes to complete complex goals.
- **Real interaction with the React DOM:** Support for clicking links/buttons and filling in controlled inputs through `nativeValueSetter` and native `input` events.
- **Visual feedback:** Highlights in real time the element the agent is acting on and shows the log of the steps performed.
- **Ultra-fast inference with Groq:** Uses Groq's OpenAI-compatible endpoint to obtain structured JSON action plans in a few tenths of a second.

---

## Technology Stack

- **React 19** + **TypeScript**
- **Vite**
- **React Router DOM**
- **Groq API** (high-speed open-weight models)

---

## Installation and Start

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd <folder-name>
   ```

## Limitations and Security

- API Key exposure (local development only): Since this is a purely frontend project (`VITE_AI_API_KEY`), the API key is included in the code executed by the browser. Do not deploy the app publicly with this configuration: in production, the call to Groq must be moved to a backend/serverless function that acts as a proxy.

- No visual vision (textual DOM only): The agent does not see screenshots of the page, but only reads the structured list of `data-ai-id` elements. Unclear or duplicate labels (`data-ai-label`) can reduce the accuracy of the actions.

# Agent Rules

- 1. Strict allowlist (`[data-ai-id]`): The agent can interact exclusively with elements that have the `data-ai-id` attribute and are currently mounted in the DOM. Arbitrary code is never executed (`eval` or `new Function`), reducing the risk of XSS and prompt injection.

- 2. Visible elements only: The AI cannot interact with elements on other pages until it has actually clicked the navigation link to reach them.

- 3. Maximum limit of 3 rounds per command: To prevent infinite loops in the case of ambiguous goals or navigation errors, the multi-page cycle runs a maximum of 3 consecutive iterations for a single command.

- 4. Forced JSON output (`response_format: { type: "json_object" }`): The model is constrained to always return valid JSON with a `thought` field (reasoning) and an `actions` array.

## Example Tests

. On the home page, "Click the increment button twice"

. On a page that is not Products, "Go to the Products page and search for monitor"

. On a page that is not Contacts, "Go to Contacts, write Giulia in the name field, I would like some information in the message field, and submit the form"

. On a page that is not Home, "Go to the Home page and click the increment button twice"
