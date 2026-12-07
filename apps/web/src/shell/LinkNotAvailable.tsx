/**
 * A link to a journey this company does not have (for example a quote
 * link opened in the bank): one plain page, no sign-in, no shell, and
 * nothing said about what the link was for.
 */
export function LinkNotAvailable() {
  return (
    <main style={{ maxInlineSize: "560px", marginInline: "auto",
      padding: "var(--space-5)" }}>
      <h1 style={{ margin: 0, fontSize: "var(--text-title)",
        fontWeight: 600 }}>This link is not available</h1>
      <p style={{ color: "var(--color-text-muted)" }}>
        The link may be old or mistyped. Ask the person who sent it for a
        new one.</p>
    </main>);
}
