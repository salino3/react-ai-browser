import { useState } from "react";

export function ProductsPage() {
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
