/** Choices live after the # of the address, so a link can be shared and nothing is sent to a server. */
export const readHash = () => new URLSearchParams(location.hash.slice(1));
export const writeHash = (o: Record<string, string>) => history.replaceState(history.state, "", `#${new URLSearchParams(o)}`);
