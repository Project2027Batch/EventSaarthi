import authLoginImage from "../../assets/auth-login.webp";

export default function AuthSplitLayout({
  children,
  panelEyebrow = "EVENTSAARTHI",
  panelTitle,
  panelSubtitle,
  panelCaption,
  panelImage = authLoginImage,
  panelImages = null,
}) {
  const hasCollage = Array.isArray(panelImages) && panelImages.length > 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 py-6 text-stone-900 sm:px-6 lg:py-10">
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_24px_60px_-20px_rgba(28,25,23,0.14)] lg:grid-cols-12">
        <div className="relative hidden min-h-[580px] flex-col justify-end overflow-hidden bg-[#180C10] p-8 text-white lg:col-span-6 lg:flex lg:p-10">
          {hasCollage ? (
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5 bg-[#180C10]">
              {panelImages.slice(0, 4).map((img, index) => (
                <div key={index} className="relative h-full w-full overflow-hidden">
                  <img
                    src={img.src}
                    alt={img.alt}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <img
              src={panelImage}
              alt="Curated Indian wedding and event celebration"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#160A0E]/82 via-[#160A0E]/20 to-transparent" />

          <div className="relative z-10 max-w-sm">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-amber-200/90 uppercase">
              {panelEyebrow}
            </p>
            <h2 className="mt-1.5 font-serif text-3xl leading-[1.15] font-semibold tracking-tight text-white">
              {panelTitle}
            </h2>
            {panelSubtitle ? (
              <p className="mt-2.5 text-sm leading-relaxed text-white/85">{panelSubtitle}</p>
            ) : null}
            {panelCaption ? (
              <p className="mt-1 text-xs leading-relaxed text-white/70">{panelCaption}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col justify-center bg-white p-6 sm:p-10 lg:col-span-6 lg:px-11 lg:py-10">
          {children}
        </div>
      </div>
    </div>
  );
}
