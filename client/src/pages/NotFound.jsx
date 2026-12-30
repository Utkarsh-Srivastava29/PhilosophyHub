import { Link } from "react-router-dom";
import Solid3D from "../components/Solid3D";
import { Magnetic, SplitReveal } from "../components/Motion";

export default function NotFound() {
  return (
    <section className="container-page grid min-h-[70vh] items-center gap-10 py-16 md:grid-cols-2">
      <div className="order-2 md:order-1">
        <p aria-hidden className="text-3d-ink animate-rise font-serif text-8xl font-semibold leading-none text-ink sm:text-9xl">404</p>
        <p className="sr-only">Error 404</p>
        <h1 className="page-title mt-3"><SplitReveal text="This page does not exist." /></h1>
        <p className="lead animate-rise mt-4 max-w-md [animation-delay:300ms]">Or, as a sceptic would say, we cannot be sure it ever did. Plato thought the real forms lay elsewhere; so does this page.</p>
        <div className="animate-rise mt-8 [animation-delay:450ms]">
          <Magnetic>
            <Link to="/" className="btn-primary !px-6 !py-3">Back to the home page</Link>
          </Magnetic>
        </div>
      </div>
      <div className="order-1 mx-auto aspect-square w-full max-w-sm md:order-2">
        <Solid3D morph label="Plato's five solids, turning one into the next" />
      </div>
    </section>
  );
}
