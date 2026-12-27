/** What a caller such as a web page may pass in from its own settings. Empty means the default. */
type EndpointSettings = {
  network?: string;
  horizonUrl?: string;
  rpcUrl?: string;
};

// Only the known Testnet services are accepted. An override must not silently send signed
// transactions to another origin.
const defaults = {
  horizonUrl: "https://horizon-testnet.stellar.org",
  rpcUrl: "https://soroban-testnet.stellar.org",
} as const;

function knownEndpoint(value: string | undefined, expected: string, key: string) {
  if (!value?.trim()) return expected;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(`${key} must be a valid URL.`);
  }
  if (url.href !== `${expected}/`) {
    throw new Error(`${key} must use the supported Testnet endpoint.`);
  }
  return expected;
}

export function parseEndpoints(settings: EndpointSettings) {
  const network = settings.network?.trim() || "testnet";
  if (network !== "testnet") {
    throw new Error("ArrivalPay currently supports Stellar Testnet only.");
  }

  return Object.freeze({
    network: "testnet" as const,
    horizonUrl: knownEndpoint(settings.horizonUrl, defaults.horizonUrl, "horizonUrl"),
    rpcUrl: knownEndpoint(settings.rpcUrl, defaults.rpcUrl, "rpcUrl"),
  });
}
