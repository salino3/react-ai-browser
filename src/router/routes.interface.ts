interface RoutePaths {
  home: string;
  products: string;
  contacts: string;
  error_page: string;
}

export const routePaths: RoutePaths = {
  home: "/",
  products: "Products",
  contacts: "/contacts",
  error_page: "*",
};

export interface AppRoute {
  path: string;
  element: React.ReactNode;
}
