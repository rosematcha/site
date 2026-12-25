// Every page, imported directly for build-time prerendering (entry-server.tsx) and tests.
import type { Pages } from "../App";

import GuestbookPage from "./GuestbookPage";
import HomePage from "./HomePage";
import NotFoundPage from "./NotFoundPage";
import PhotosPage from "./PhotosPage";
import ProjectPage from "./ProjectPage";
import ProjectsPage from "./ProjectsPage";
import ResumePage from "./ResumePage";
import SetPage from "./SetPage";

export const pages: Pages = {
  Home: HomePage,
  Projects: ProjectsPage,
  Project: ProjectPage,
  Resume: ResumePage,
  Photos: PhotosPage,
  Set: SetPage,
  Guestbook: GuestbookPage,
  NotFound: NotFoundPage,
};
