import { accountRecord, httpStatus } from "@arrivalpay/stellar";

/** What an account holds on Testnet, or null when nobody has opened it there yet. */
export async function xlmOf(address: string): Promise<string | null> {
  try {
    const { balances } = await accountRecord(address);
    return balances.find(({ asset_type }) => asset_type === "native")?.balance ?? null;
  } catch (error) {
    if (httpStatus(error) === 404) return null;
    throw error;
  }
}
