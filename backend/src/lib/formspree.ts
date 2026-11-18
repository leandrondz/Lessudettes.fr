// Transmet un message du formulaire de contact à Formspree, qui l'envoie par email à l'équipe.
// L'adresse est dans backend/.env (FORMSPREE_ENDPOINT) : elle n'apparaît jamais dans le code du site public.

export const formspreeEnabled = () => Boolean(process.env.FORMSPREE_ENDPOINT);

export async function sendToFormspree(m: { name: string; email: string; message: string }) {
  const endpoint = process.env.FORMSPREE_ENDPOINT;
  if (!endpoint) return false;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: m.name,
        email: m.email, // Formspree s'en sert comme adresse de réponse
        message: m.message,
        _subject: `Nouveau message de ${m.name} (site Les Sudettes)`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Formspree a refusé le message (${res.status}) :`, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (err) {
    console.error("Formspree injoignable :", (err as Error).message);
    return false;
  }
}
