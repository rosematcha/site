import { Link } from "react-router-dom";

import { Layout } from "../components/Layout";
import { usePageMeta } from "../hooks/usePageMeta";

export default function NotFoundPage() {
  usePageMeta("Page not found");
  return (
    <Layout page={null} pageClass="page-404">
      <section className="nf">
        <h1>Page not found</h1>
        <p>Nothing lives at this address. Head back home or pick a page below.</p>
        <Link className="rm-button" to="/">
          Back home
        </Link>
      </section>
    </Layout>
  );
}
