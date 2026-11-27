import { Dialog } from "@varlet/ui";

export async function confirmWithVarlet(
  message: string,
  confirmButtonText: string,
  cancelButtonText: string,
): Promise<boolean> {
  return (
    (await Dialog({
      message,
      confirmButtonText,
      cancelButtonText,
    })) === "confirm"
  );
}
