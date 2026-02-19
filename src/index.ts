import { exportWithReferences } from "./export";
import type { BlockContext } from "./types";

const COMMAND_LABEL = "Export with References";

function getBlockUidFromContext(block: BlockContext): string {
  const uid = block?.["block-uid"];
  if (typeof uid === "string" && uid.trim().length > 0) {
    return uid.trim();
  }
  return "";
}

function getCurrentPageOrBlockUid(): string | null {
  // Try focused block first
  try {
    const focused = window.roamAlphaAPI.ui.getFocusedBlock?.();
    const uid = focused?.["block-uid"];
    if (uid) return uid;
  } catch {
    // ignore
  }

  // Fall back to current page
  try {
    return window.roamAlphaAPI.ui.mainWindow.getOpenPageOrBlockUid?.() || null;
  } catch {
    return null;
  }
}

async function contextMenuCallback(blockContext: BlockContext): Promise<void> {
  const uid = getBlockUidFromContext(blockContext);
  if (!uid) {
    console.warn("roam-export-references: Could not determine block UID from context menu");
    return;
  }
  await exportWithReferences(uid);
}

async function commandPaletteCallback(): Promise<void> {
  const uid = getCurrentPageOrBlockUid();
  if (!uid) {
    console.warn("roam-export-references: No page or block in focus");
    return;
  }
  await exportWithReferences(uid);
}

async function onload(): Promise<void> {
  await window.roamAlphaAPI.ui.blockContextMenu.addCommand({
    label: COMMAND_LABEL,
    callback: contextMenuCallback,
  });

  window.roamAlphaAPI.ui.commandPalette.addCommand({
    label: COMMAND_LABEL,
    callback: commandPaletteCallback,
  });
}

async function onunload(): Promise<void> {
  await window.roamAlphaAPI.ui.blockContextMenu.removeCommand({
    label: COMMAND_LABEL,
  });

  window.roamAlphaAPI.ui.commandPalette.removeCommand({
    label: COMMAND_LABEL,
  });
}

export default { onload, onunload };
