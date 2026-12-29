import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="page-title mt-3">This page does not exist.</h1>
        <p className="lead mx-auto mt-4 max-w-md">Or, as a sceptic would say, we cannot be sure it ever did.</p>
        <Link to="/" className="btn-primary mt-8">
          Back to the home page
        </Link>
      </div>
    </section>
  );
}
