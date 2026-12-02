"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import { addSeatsAction } from "@/app/actions";

export function AddSeatsForm() {
  const router = useRouter();
  const [count, setCount] = React.useState("10");
  const [pending, startTransition] = React.useTransition();
  const [message, setMessage] = React.useState<string | null>(null);

  function add() {
    setMessage(null);
    startTransition(async () => {
      const result = await addSeatsAction(Number(count));
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setMessage(`Added ${count} seats.`);
      router.refresh();
      setTimeout(() => setMessage(null), 2500);
    });
  }

  return (
    <div>
      <div className="flex gap-2.5">
        <Input
          type="number"
          min={1}
          max={500}
          value={count}
          onChange={(e) => setCount(e.target.value)}
          aria-label="Number of seats to add"
          className="h-11 flex-1"
        />
        <Button onClick={add} disabled={pending} className="shrink-0">
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          {pending ? "Adding…" : "Add seats"}
        </Button>
      </div>
      {message ? <p className="mt-2 text-[12px] text-muted">{message}</p> : null}
    </div>
  );
}
