import { useState } from "react";

export function ProductsPage() {
  const [search, setSearch] = useState("");
  const items = [
    "Laptop Pro",
    "Mechanical Keyboard",
    "4K Monitor",
    "Wireless Mouse",
  ];
  const filtered = items.filter((i) =>
    i.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <h2>Products</h2>
      <input
        data-ai-id="input-search-product"
        data-ai-label="Product search input"
        placeholder="Search product..."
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
