/** For tests only. The chat reads what is left in the background; its request must not take an answer that was written for a question. */
export const asideUsage = (rest: typeof fetch, said: () => object | null = () => null): typeof fetch => (async (url, init) => {
  if (!/\/ask\/usage$/.test(String(url))) return rest(url, init);
  const answer = said();
  return answer ? new Response(JSON.stringify(answer), { status: 200 }) : new Response("{}", { status: 503 });
}) as typeof fetch;
