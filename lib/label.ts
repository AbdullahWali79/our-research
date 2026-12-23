/** Name for a dropdown; adds the email when two people share a name. */
export const personLabel = (m: { name: string; email: string }, all: { name: string }[]) =>
  all.filter((x) => x.name === m.name).length > 1 ? `${m.name} (${m.email})` : m.name;
