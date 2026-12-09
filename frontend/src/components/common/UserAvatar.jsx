import { useEffect, useState } from "react";

function getInitials(user) {
  const source = user?.name || user?.businessName || user?.email || "ES";
  return source
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const SIZE_CLASSES = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-14 w-14 text-base",
};

export default function UserAvatar({ user, size = "md", className = "" }) {
  const avatarSrc = user?.avatarUrl || user?.avatar || "";
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (avatarSrc && !imgFailed) {
    return (
      <img
        src={avatarSrc}
        alt={user?.name || "User avatar"}
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-full border border-stone-200 object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-slate-900 font-semibold text-white select-none ${sizeClass} ${className}`}
    >
      {getInitials(user)}
    </div>
  );
}
