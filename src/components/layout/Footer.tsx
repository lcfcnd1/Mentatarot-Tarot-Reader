export function Footer({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`text-center text-xs text-onSurfaceVariant ${className}`}
    >
      Copyright MentaTarot
    </footer>
  );
}