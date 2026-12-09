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
};

export default function UserAvatar({ user, size = "md", className = "" }) {
  const avatarSrc = user?.avatarUrl || user?.avatar;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (avatarSrc) {
    return (
      <img
        src={avatarSrc}
        alt={user?.name || "User avatar"}
        className={`shrink-0 rounded-full border border-slate-200 object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--es-navy)] font-semibold text-white select-none ${sizeClass} ${className}`}
    >
      {getInitials(user)}
    </div>
  );
}
