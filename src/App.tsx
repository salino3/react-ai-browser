import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./layouts";
import { ContactPage, HomePage, ProductsPage } from "./pages";

export default function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/contacts" element={<ContactPage />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}
