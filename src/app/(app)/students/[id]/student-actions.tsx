"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreVertical, Pencil, UserCheck, UserX } from "lucide-react";
import { Button, FieldError, Input, Label } from "@/components/ui/primitives";
import { setStudentInactiveAction, updateStudentAction } from "@/app/actions";

export function StudentActions({
  studentId,
  fullName,
  mobile,
  isActive,
}: {
  studentId: string;
  fullName: string;
  mobile: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [name, setName] = React.useState(fullName);
  const [phone, setPhone] = React.useState(mobile);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await updateStudentAction({
        studentId,
        fullName: name,
        mobile: phone,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  function inactivate() {
    setError(null);
    startTransition(async () => {
      const result = await setStudentInactiveAction(studentId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setConfirming(false);
      router.refresh();
    });
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            aria-label="Student actions"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-sunken"
          >
            <MoreVertical className="h-[18px] w-[18px]" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-[90] min-w-[200px] rounded-2xl border border-line bg-surface-raised p-1.5 shadow-lg"
          >
            <DropdownMenu.Item
              onSelect={() => setEditing(true)}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] text-ink outline-none data-[highlighted]:bg-surface-sunken"
            >
              <Pencil className="h-4 w-4 text-muted" />
              Edit details
            </DropdownMenu.Item>
            {isActive ? (
              <DropdownMenu.Item
                onSelect={() => setConfirming(true)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] text-danger outline-none data-[highlighted]:bg-danger-soft"
              >
                <UserX className="h-4 w-4" />
                Mark inactive
              </DropdownMenu.Item>
            ) : (
              <DropdownMenu.Item
                disabled
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] text-faint"
              >
                <UserCheck className="h-4 w-4" />
                Inactive — re-admit to restore
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {(editing || confirming) && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[3px]"
            onClick={() => !pending && (setEditing(false), setConfirming(false))}
          />
          <div className="relative w-full rounded-t-[28px] border border-line bg-surface p-6 shadow-2xl sm:max-w-md sm:rounded-[28px]">
            {editing ? (
              <>
                <h3 className="font-display text-[21px] font-bold">Edit details</h3>
                <div className="mt-5 space-y-4">
                  <div>
                    <Label htmlFor="edit-name">Full name</Label>
                    <Input
                      id="edit-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-mobile">Mobile / WhatsApp</Label>
                    <Input
                      id="edit-mobile"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <FieldError>{error}</FieldError>
                  <div className="flex gap-3 pt-1">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setEditing(false)}
                      disabled={pending}
                    >
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={save} disabled={pending}>
                      {pending ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
                  <UserX className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <h3 className="font-display text-[21px] font-bold">
                  Mark {fullName.split(" ")[0]} inactive?
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">
                  Their seat will be freed and future billing will stop. Fee history
                  and any outstanding dues are preserved.
                </p>
                <FieldError>{error}</FieldError>
                <div className="mt-6 flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setConfirming(false)}
                    disabled={pending}
                  >
                    Keep active
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1"
                    onClick={inactivate}
                    disabled={pending}
                  >
                    {pending ? "Working…" : "Mark inactive"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
