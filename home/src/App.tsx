import { Suspense, type ComponentType } from "react";

import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { useRouteFocus } from "./hooks/useRouteFocus";

export interface Pages {
  Home: ComponentType;
  Projects: ComponentType;
  Project: ComponentType;
  Resume: ComponentType;
  Photos: ComponentType;
  Set: ComponentType;
  Guestbook: ComponentType;
  NotFound: ComponentType;
}

export default function App({ pages: P }: { pages: Pages }) {
  useRouteFocus();
  const { pathname } = useLocation();
  return (
    <Suspense key={pathname} fallback={null}>
      <Routes key={pathname}>
        <Route caseSensitive element={<P.Home />} path="/" />
        <Route caseSensitive element={<P.Projects />} path="/projects" />
        <Route caseSensitive element={<P.Project />} path="/projects/:projectId" />
        <Route caseSensitive element={<Navigate replace to="/projects" />} path="/work" />
        <Route caseSensitive element={<P.Resume />} path="/resume" />
        <Route caseSensitive element={<P.Photos />} path="/photos" />
        <Route caseSensitive element={<P.Set />} path="/photos/:eventId" />
        <Route caseSensitive element={<P.Guestbook />} path="/guestbook" />
        <Route element={<P.NotFound />} path="*" />
      </Routes>
    </Suspense>
  );
}
