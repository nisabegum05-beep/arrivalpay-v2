import type { Horizon } from "@stellar/stellar-sdk";
import { sleep } from "./sleep.ts";

type Client = Pick<Horizon.Server["httpClient"], "defaults">;
type Adapter = NonNullable<Client["defaults"]["adapter"]>;
type Request = Parameters<Adapter>[0];

/** The pauses between the tries: half a minute in all, because a connection can be gone for that long. */
const PAUSES_MS = [1_000, 2_000, 4_000, 8_000, 15_000];
const TOO_MANY_REQUESTS = 429;
const SERVER_PROBLEM = 500;

/**
 * Lets a client ask again when a question got no answer. `isQuestion` must be true only for requests
 * that change nothing. Whatever sends a transaction has its own rules in `submission.ts`.
 */
export function askAgain(client: Client, isQuestion: (request: Request) => boolean): void {
  const { adapter } = client.defaults;
  if (!adapter) return;
  client.defaults.adapter = async (request) => {
    for (const pause of PAUSES_MS) {
      try {
        return await adapter(request);
      } catch (error) {
        if (!isQuestion(request) || isAnswer(error)) throw error;
        await sleep(pause);
      }
    }
    return adapter(request);
  };
}

/** Also a refusal is an answer, such as "there is no such account". */
function isAnswer(error: unknown): boolean {
  const { response } = error as { response?: { status?: number } };
  const status = response?.status;
  return status !== undefined && status !== TOO_MANY_REQUESTS && status < SERVER_PROBLEM;
}
