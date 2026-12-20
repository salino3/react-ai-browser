import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { ContactPage, HomePage, ProductsPage } from "../pages";
import { routePaths, type AppRoute } from "./routes.interface";

// Lazy load the layout components
const LazyMainLayout = lazy(() => import("../layouts/main-layout/main.layout"));

//
const routes: AppRoute[] = [
  {
    path: routePaths.home,
    element: <HomePage />,
  },
  {
    path: routePaths.products,
    element: <ProductsPage />,
  },
  {
    path: routePaths.contacts,
    element: <ContactPage />,
  },
];

const LoadingFallback: React.FC = () => (
  <div
    className="loading-fallback"
    style={{ padding: "2rem", color: "#e1e1e6", textAlign: "center" }}
  >
    <h2>Loading...</h2>
  </div>
);

const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LazyMainLayout>
        <Routes>
          {routes.map((route: AppRoute) => (
            <Route path={route.path} element={route.element} />
          ))}
          <Route path={routePaths.error_page} element={<HomePage />} />
        </Routes>
      </LazyMainLayout>
    </Suspense>
  );
};

export default AppRouter;
