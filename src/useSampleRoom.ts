// The sample room this browser is using. One lasts an hour, and reloading comes back to it.
import { useMutation } from "convex/react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { browserId, keep, recall } from "./keep";
import { readRefusal, type Refusal } from "./refusal";

/** One at a time, however often the page asks. */
let making: Promise<string> | null = null;

/** Makes a room only when `wanted`, so just looking around costs nothing. */
export function useSampleRoom(wanted: boolean) {
  const create = useMutation(api.rooms.createSample);
  const [code, setCode] = useState(() => recall("sample"));
  const [trouble, setTrouble] = useState<Refusal>();

  useEffect(() => {
    if (!wanted || code || trouble) return;
    let here = true;
    making ??= create({ browser: browserId() })
      .then(({ code }) => {
        keep("sample", code);
        return code;
      })
      .finally(() => (making = null));
    making.then(
      (made) => here && setCode(made),
      (thrown) => here && setTrouble(readRefusal(thrown)),
    );
    return () => {
      here = false;
    };
  }, [wanted, code, trouble, create]);

  const renew = useCallback(() => {
    keep("sample", null);
    setTrouble(undefined);
    setCode(null);
  }, []);

  return { code, trouble, renew };
}
