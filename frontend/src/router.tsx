import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HostPage } from "./pages/HostPage.js";
import { ViewerPage } from "./pages/ViewerPage.js";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/view" replace />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/view" element={<ViewerPage />} />
      </Routes>
    </BrowserRouter>
  );
}
