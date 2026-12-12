# React AI Browser Agent

Un prototipo realizzato con **React 19**, **TypeScript** e **Vite** che permette a un LLM (tramite **Groq API**) di navigare e interagire autonomamente con l'interfaccia web al posto dell'utente (cliccando link nella navbar, compilando form e inviando messaggi tramite comandi in linguaggio naturale).

---

## Funzionalità principali

- **Navigazione autonoma multi-step:** L'AI legge gli elementi interattivi presenti nella pagina (`[data-ai-id]`), pianifica le azioni e si sposta automaticamente tra le rotte di React Router per completare obiettivi complessi.
- **Interazione reale con il DOM React:** Supporto per click su link/pulsanti e compilazione di input controllati tramite `nativeValueSetter` ed eventi `input` nativi.
- **Feedback visivo:** Evidenzia in tempo reale l'elemento su cui l'agente sta agendo e mostra il log dei passaggi eseguiti.
- **Inferenza ultra-rapida con Groq:** Utilizza l'endpoint compatibile OpenAI di Groq per ottenere piani d'azione strutturati in JSON in pochi decimi di secondo.

---

## Stack Tecnologico

- **React 19** + **TypeScript**
- **Vite**
- **React Router DOM**
- **Groq API** (modelli open-weight ad alta velocità)

---

## Installazione e Avvio

1. **Clona il repository:**
   ```bash
   git clone <url-del-tuo-repository>
   cd <nome-cartella>
   ```

## Limitazioni e Sicurezza

- Esposizione della API Key (Solo per sviluppo locale): Essendo un progetto puramente frontend (VITE_AI_API_KEY), la chiave API viene inclusa nel codice eseguito dal browser. Non deployare l'app pubblicamente con questa configurazione: in produzione è necessario spostare la chiamata a Groq su un backend/serverless function che faccia da proxy.

- Nessuna visione visiva (solo DOM testuale): L'agente non vede screenshot della pagina, ma legge solo la lista strutturata degli elementi data-ai-id. Etichette (data-ai-label) poco chiare o duplicate possono ridurre la precisione delle azioni.

# Regole dell'Agente

- 1. Allowlist rigorosa ([data-ai-id]): L'agente può interagire esclusivamente con gli elementi dotati dell'attributo data-ai-id attualmente montati nel DOM. Non viene mai eseguito codice arbitrario (eval o new Function), rischio di XSS e prompt injection.

- 2. Solo elementi visibili: L'AI non può interagire con elementi di altre pagine finché non ha effettivamente cliccato il link di navigazione per raggiungerle.

- 3. Limite massimo di 3 round per comando: Per prevenire loop infiniti in caso di obiettivi ambigui o errori di navigazione, il ciclo multi-pagina esegue al massimo 3 iterazioni consecutive per singolo comando.

- 4. Output JSON forzato (response_format: { type: "json_object" }): Il modello è vincolato a restituire sempre un JSON valido con campo thought (ragionamento) e array actions.

## Tests di esempio

. In home page, "Clicca due volte il bottone incrementa"

. In una pagina che non è prodotti, "Vai nella pagina prodotti e cerca monitor"

. In una pagina che non è contatti, "Spostati su contatti, scrivi Giulia nel nome, vorrei informazioni nel messaggio e invia il form"

. In una pagina che non è home, "Vai nella pagina home e clicca due volte il bottone incrementa"
