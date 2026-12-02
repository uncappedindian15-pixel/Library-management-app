"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button, FieldError, Input, Label } from "@/components/ui/primitives";
import { updateLibraryProfileAction } from "@/app/actions";

type Initial = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  seatCount: number;
  fullTimeFee: number;
  htMorningFee: number;
  htAfternoonFee: number;
};

export function SettingsForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  function submit(formData: FormData) {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await updateLibraryProfileAction({
        name: String(formData.get("name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        email: String(formData.get("email") ?? ""),
        address: String(formData.get("address") ?? ""),
        city: String(formData.get("city") ?? ""),
        state: String(formData.get("state") ?? ""),
        seatCount: Number(formData.get("seatCount") ?? initial.seatCount),
        fullTimeFee: Number(formData.get("fullTimeFee") ?? 0),
        htMorningFee: Number(formData.get("htMorningFee") ?? 0),
        htAfternoonFee: Number(formData.get("htAfternoonFee") ?? 0),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <div>
        <Label htmlFor="name">Library name</Label>
        <Input id="name" name="name" defaultValue={initial.name} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            name="phone"
            inputMode="numeric"
            defaultValue={initial.phone}
            required
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={initial.email}
            placeholder="library@example.com"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          name="address"
          defaultValue={initial.address}
          placeholder="Street, area"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="city">City</Label>
          <Input id="city" name="city" defaultValue={initial.city} />
        </div>
        <div>
          <Label htmlFor="state">State</Label>
          <Input id="state" name="state" defaultValue={initial.state} />
        </div>
      </div>

      <div className="border-t border-line pt-4">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Default slot fees (₹ / month)
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="fullTimeFee">Full Time</Label>
            <Input
              id="fullTimeFee"
              name="fullTimeFee"
              type="number"
              min={0}
              step="1"
              defaultValue={initial.fullTimeFee}
              required
            />
          </div>
          <div>
            <Label htmlFor="htMorningFee">Morning</Label>
            <Input
              id="htMorningFee"
              name="htMorningFee"
              type="number"
              min={0}
              step="1"
              defaultValue={initial.htMorningFee}
              required
            />
          </div>
          <div>
            <Label htmlFor="htAfternoonFee">Afternoon</Label>
            <Input
              id="htAfternoonFee"
              name="htAfternoonFee"
              type="number"
              min={0}
              step="1"
              defaultValue={initial.htAfternoonFee}
              required
            />
          </div>
        </div>
      </div>

      <input type="hidden" name="seatCount" value={initial.seatCount} />
      <FieldError>{error}</FieldError>

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={pending} className="flex-1 sm:flex-none">
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {saved ? (
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-success">
            <Check className="h-4 w-4" strokeWidth={2.5} />
            Saved
          </span>
        ) : null}
      </div>
    </form>
  );
}
