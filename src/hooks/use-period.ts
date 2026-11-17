import { useMemo, useState } from "react";
import { periodRange, type PeriodKey } from "@/lib/period";

export function usePeriod(initial: PeriodKey = "90d") {
  const [period, setPeriod] = useState<PeriodKey>(initial);
  const def = periodRange("30d");
  const [from, setFrom] = useState(def.fromDay);
  const [to, setTo] = useState(def.toDay);
  const range = useMemo(() => periodRange(period, from, to), [period, from, to]);
  return { period, setPeriod, from, setFrom, to, setTo, range };
}
