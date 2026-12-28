import type { PaymentRequest } from "@arrivalpay/core";
import { findPayment, type PaymentSearch } from "@arrivalpay/stellar";
import { useEffect, useState } from "react";

/** Looks whether somebody has already paid this. Undefined until that is answered. */
export function useSearch(request: PaymentRequest): [PaymentSearch | undefined, () => void] {
  const [search, setSearch] = useState<PaymentSearch>();
  const [round, setRound] = useState(1);
  useEffect(() => {
    let isOutdated = false;
    void findPayment(request).then((found) => {
      if (!isOutdated) setSearch(found);
    });
    return () => {
      isOutdated = true;
    };
  }, [request, round]);
  const searchAgain = () => {
    setSearch(undefined);
    setRound(round + 1);
  };
  return [search, searchAgain];
}
