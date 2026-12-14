const BULLET = /^\s*[-*•]\s+/;

/**
 * Plain text written in the admin, rendered as paragraphs: a blank line starts
 * a new paragraph, and a block whose lines all start with "- " is a list.
 */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text
    .trim()
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className={`space-y-4 text-[15.5px] leading-[1.8] text-foreground/90 sm:text-base ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => BULLET.test(l))) {
          return (
            <ul key={i} className="space-y-2">
              {lines.map((l, j) => (
                <li key={j} className="relative pl-6">
                  <span aria-hidden="true" className="absolute top-[0.8em] left-1 size-1.5 rounded-full bg-primary" />
                  {l.replace(BULLET, "")}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}
