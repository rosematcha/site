export type NavPage = "Home" | "Projects" | "Photos" | "Resume" | "Guestbook";

export interface NavItem {
  name: NavPage;
  to: string;
}

export const MAIL = "howdy@rosematcha.com";

export const NAV_PAGES: NavItem[] = [
  { name: "Home", to: "/" },
  { name: "Projects", to: "/projects" },
  { name: "Photos", to: "/photos" },
  { name: "Resume", to: "/resume" },
  { name: "Guestbook", to: "/guestbook" },
];
