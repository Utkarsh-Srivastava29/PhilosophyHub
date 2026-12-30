import Solid3D from "../Solid3D";
import { SplitReveal, Spotlight } from "../Motion";

/** Inner-page hero: moving aurora, pointer glow, a word-by-word title and a rotating 3D solid. */
export default function PageHeader({ eyebrow, title, children, actions, solid = "icosahedron" }) {
  return (
    <header className="relative -mt-16 overflow-hidden border-b border-line pt-16">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="aurora absolute -right-[10%] -top-[60%] h-[34rem] w-[34rem] rounded-full opacity-70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(31,26,23,0.07)_1px,transparent_0)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,#000,transparent_90%)]" />
        <div className="grain absolute inset-0" />
      </div>
      <Spotlight />
      <div aria-hidden className="animate-float pointer-events-none absolute right-[4%] top-1/2 hidden h-64 w-64 -translate-y-1/2 md:block lg:right-[8%] lg:h-72 lg:w-72">
        <Solid3D shape={solid} />
      </div>
      <div className="container-page relative flex flex-col gap-6 py-14 sm:py-20 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl md:max-w-xl lg:max-w-2xl">
          {eyebrow && <p className="eyebrow animate-rise">{eyebrow}</p>}
          <h1 className="page-title mt-3">
            <SplitReveal text={title} step={55} />
          </h1>
          {children && <p className="lead animate-rise mt-4 [animation-delay:250ms]">{children}</p>}
          {actions && <div className="animate-rise mt-6 flex flex-wrap gap-3 [animation-delay:350ms]">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
