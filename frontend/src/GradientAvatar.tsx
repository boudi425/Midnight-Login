import pfpIcon from "./assets/pfp.jpg";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

interface GradientAvatarProps {
  /** Avatar image URL (defaults to the app's default profile picture) */
  src?: string;
  /** Alt text for the image */
  alt?: string;
  /** Size variant, matches the .avatar-* utilities (sm/md/lg/xl) */
  size?: AvatarSize;
  /** Extra Tailwind / CSS classes */
  className?: string;
}

/**
 * GradientAvatar
 * --------------
 * Renders an avatar with a gradient border that uses the same gradient as
 * the primary button (--mc-gradient-accent: electric blue -> violet).
 *
 * @example
 * <GradientAvatar src={data.avatar} size="md" alt={data.username} />
 */
export default function GradientAvatar({
  src = pfpIcon,
  alt = "User avatar",
  size = "md",
  className,
}: GradientAvatarProps) {
  return (
    <div className={`avatar-gradient-border ${className ?? ""}`}>
      <img
        src={src}
        alt={alt}
        className={`avatar avatar-${size}`}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </div>
  );
}
