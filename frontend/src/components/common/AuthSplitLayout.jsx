import { CheckCircle2 } from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import Navbar from "./Navbar";

export default function AuthSplitLayout({
  children,
  panelTitle,
  panelSubtitle,
  highlights = [],
}) {
  return (
    <div className="min-h-screen bg-slate-50/70">
      <Navbar />

      <div className="mx-auto flex max-w-6xl items-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_60px_-24px_rgba(15,23,42,0.12)] lg:grid-cols-12">
          <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:col-span-6 lg:flex lg:p-12">
            <img
              src={celebrationEventImage}
              alt="Curated event venue lighting and table setup"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/60" />

            <div className="relative z-10">
              <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">
                EventSaarthi
              </span>

              <h2 className="mt-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl sm:leading-snug">
                {panelTitle}
              </h2>
              {panelSubtitle ? (
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {panelSubtitle}
                </p>
              ) : null}
            </div>

            <div className="relative z-10 mt-10 space-y-4">
              {highlights.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-white/85"
                    strokeWidth={1.75}
                  />
                  <span className="text-sm leading-relaxed text-slate-200">{item}</span>
                </div>
              ))}

              <div className="border-t border-white/15 pt-5 text-xs text-slate-400">
                Trusted workflows for event hosts, service vendors, and coordinators.
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center bg-white p-7 sm:p-10 lg:col-span-6 lg:p-12">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
