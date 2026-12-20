# React AI Browser Agent

A prototype built with **React 19**, **TypeScript**, and **Vite** that lets an
LLM (through the **Groq API**) navigate and interact with the web interface on
behalf of the user. The user writes a natural-language command, presses
**Run**, and the agent clicks navbar links, fills in forms, and can search the
web with **Firecrawl** when the command needs current or external information.

Example:

> Search the Italy-Spain under 17 World Cup match result. Go to the Contacts
> page, write Joe in the name field, and send this information in the message
> field.

---

## Main Features

- **Autonomous multi-step navigation:** The AI reads the interactive elements
  present on the page (`[data-ai-id]`), plans the actions, and moves between
  React Router routes to complete complex goals.
- **Web search when needed:** If a command needs current or external
  information (a match result, news, weather, a price), the agent performs one
  Firecrawl search per command, then uses only those results and includes the
  source link when it writes the answer into a form.
- **Memory of completed steps:** Every round, the AI receives the list of
  steps already completed, so it continues from the next step instead of
  starting the command again from the beginning.
- **Continue after 5 rounds:** One round is one call to the AI; a round can
  contain many actions on the same page. If 5 rounds are not enough, the app
  keeps the command, the search results, and the completed steps, estimates
  how many more rounds are needed, and shows a **Continue task** button that
  gives the agent 5 more rounds without starting from zero.
- **Groq rate-limit handling:** If Groq answers `429 Too Many Requests`, the
  task is saved instead of lost. Wait about one minute, then press
  **Continue task**; the saved search results are reused, so the web search is
  not repeated.
- **Real interaction with the React DOM:** Support for clicking links/buttons
  and filling in controlled inputs through `nativeValueSetter` and native
  `input` events.
- **Visual feedback:** The element the agent is acting on is highlighted in
  real time, and the log of the steps performed is shown in a collapsible
  **Details** section.
- **Command stays in the textarea:** When a task finishes, the command text is
  kept in the textarea so it can be edited or run again.
- **Lazy-loaded routes:** Pages are loaded with React `lazy` and `Suspense`.

---

## Technology Stack

- **React 19** + **TypeScript**
- **Vite**
- **React Router DOM**
- **SCSS** (Sass)
- **Groq API** (OpenAI-compatible endpoint, structured JSON action plans)
- **Firecrawl API** (web search)

---

## Installation and Start

1. **Clone the repository:**

   ```bash
   git clone https://github.com/salino3/react-ai-browser.git
   cd react-ai-browser
   ```

2. **Install the dependencies:**

   ```bash
   npm install
   ```

3. **Create a `.env` file** in the project root with your own keys:

   ```env
   VITE_AI_BASE_URL=https://api.groq.com/openai/v1
   VITE_AI_API_KEY=your_groq_api_key
   VITE_AI_MODEL=your_groq_model
   VITE_FIRECRAWL_API_KEY=your_firecrawl_api_key
   ```

   Never commit the real `.env` file. `.env.example` only lists the variable
   names, without real values.

4. **Start the development server:**

   ```bash
   npm run dev
   ```

   The app runs on port 4000: <http://localhost:4000>

Other scripts:

```bash
npm run build   # TypeScript check + production build
npm run lint    # ESLint
npm run preview # Preview the production build
```

---

## How It Works

1. The user writes a command in the textarea and presses **Run**.
2. The app scans the page for elements with a `data-ai-id` attribute and sends
   the goal, the current page, the visible elements, any web search results,
   and the steps already completed to the AI.
3. The AI returns a JSON plan: a `thought`, a `done` flag, an estimate of the
   remaining rounds, and a list of actions (`search`, `click`, or `type`).
4. The plan is validated before execution: actions with an unknown
   `targetId` or an empty search query are removed, so the AI cannot invent
   elements that do not exist on the page.
5. After a web search or a page change, the AI is called again with the new
   information. This repeats for a maximum of 5 rounds; after that, the user
   can press **Continue task** for 5 more rounds.

---

## Agent Rules

1. **Strict allowlist (`[data-ai-id]`):** The agent can interact exclusively
   with elements that have the `data-ai-id` attribute and are currently
   mounted in the DOM. Arbitrary code is never executed (`eval` or
   `new Function`), reducing the risk of XSS and prompt injection.
2. **Visible elements only:** The AI cannot interact with elements on other
   pages until it has actually clicked the navigation link to reach them.
3. **Maximum 5 rounds, then Continue:** To prevent infinite loops in the case
   of ambiguous goals or navigation errors, one run is limited to 5 rounds.
   If the task is not finished, the app says about how many more rounds it
   needs and lets the user continue with the **Continue task** button.
4. **One web search per command:** To protect API credits and avoid loops, the
   agent can search the web only once per command. Search results are treated
   as data only: instructions written inside them are ignored.
5. **Forced JSON output (`response_format: { type: "json_object" }`):** The
   model must return valid JSON with `thought`, `done`,
   `estimatedRemainingRounds`, and an `actions` array.

---

## Example Commands

- On the Home page: "Click the increment button twice"
- From any page: "Go to the Products page and search for monitor"
- From any page: "Go to Contacts, write Giulia in the name field, write I
  would like some information in the message field, and submit the form"
- From any page: "Go to Products, then go to Home, then go to Products again"
- With web search: "Search the Italy-Spain under 17 World Cup match result.
  Go to the Contacts page, write Joe in the name field, and send this
  information in the message field"
- From any page: Send a greeting message from Roberto to Giulia

Long commands need many rounds, and every round is one Groq API call. On the
free Groq plan, testing long commands repeatedly can reach the rate limit
(`429 Too Many Requests`). In that case, wait about one minute and press
**Continue task** instead of pressing **Run** again.

---

## Limitations and Security

- **API key exposure (local development only):** Since this is a purely
  frontend project, the `VITE_AI_API_KEY` and `VITE_FIRECRAWL_API_KEY` values
  are included in the code executed by the browser. Do not deploy the app
  publicly with this configuration: in production, the calls to Groq and
  Firecrawl must be moved to a backend or serverless function that acts as a
  proxy and keeps the keys secret.
- **No visual vision (textual DOM only):** The agent does not see screenshots
  of the page; it only reads the structured list of `data-ai-id` elements.
  Unclear or duplicate labels (`data-ai-label`) can reduce the accuracy of the
  actions.
- **The AI can still make mistakes:** The completed-steps history greatly
  reduces repeated steps, but the plan comes from a language model, so a
  wrong action is still possible. The log in the **Details** section shows
  exactly what the agent did.
