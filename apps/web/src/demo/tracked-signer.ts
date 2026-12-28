import type { Signer } from "@arrivalpay/stellar";
import type { ActionState } from "./action.ts";
import type { OpenTransactions } from "./storage.ts";

/** Tells the screen about the signature and saves the transaction before it can be sent. */
export function trackedSigner(
  signer: Signer,
  show: (state: ActionState) => void,
  open: OpenTransactions,
  currentAction: () => string,
): Signer {
  return {
    address: signer.address,
    sign: async (prepared) => {
      show({ phase: "signing", fee: prepared.fee });
      const signed = await signer.sign(prepared);
      open.keep(signer.address, { ...prepared, id: currentAction() });
      show({ phase: "sent", hash: prepared.hash });
      return signed;
    },
  };
}
