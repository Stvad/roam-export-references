import { exportWithReferences } from "./export";
import type { BlockContext } from "./types";

const EXPORT_LABEL = "Export with References";
const EXPORT_PAGE_LABEL = "Export Page with References";

function getBlockUidFromContext(block: BlockContext): string {
  const uid = block?.["block-uid"];
  if (typeof uid === "string" && uid.trim().length > 0) {
    return uid.trim();
  }
  return "";
}

function getFocusedBlockUid(): string | null {
  try {
    const focused = window.roamAlphaAPI.ui.getFocusedBlock?.();
    const uid = focused?.["block-uid"];
    return uid || null;
  } catch {
    return null;
  }
}

async function getCurrentPageUid(): Promise<string | null> {
  try {
    const uid = await window.roamAlphaAPI.ui.mainWindow.getOpenPageOrBlockUid?.();
    return uid || null;
  } catch {
    return null;
  }
}

// Context menu: always exports the specific block that was right-clicked
async function contextMenuCallback(blockContext: BlockContext): Promise<void> {
  const uid = getBlockUidFromContext(blockContext);
  if (!uid) {
    console.warn("roam-export-references: Could not determine block UID from context menu");
    return;
  }
  await exportWithReferences(uid);
}

// "Export with References" from command palette:
// If a block is focused, export that block. Otherwise export the current page.
async function exportCallback(): Promise<void> {
  const uid = getFocusedBlockUid() || (await getCurrentPageUid());
  if (!uid) {
    console.warn("roam-export-references: No page or block in focus");
    return;
  }
  await exportWithReferences(uid);
}

// "Export Page with References" from command palette:
// Always exports the current page, ignoring which block is focused.
async function exportPageCallback(): Promise<void> {
  const uid = await getCurrentPageUid();
  if (!uid) {
    console.warn("roam-export-references: No page in focus");
    return;
  }
  await exportWithReferences(uid);
}

async function onload(): Promise<void> {
  await window.roamAlphaAPI.ui.blockContextMenu.addCommand({
    label: EXPORT_LABEL,
    callback: contextMenuCallback,
  });

  window.roamAlphaAPI.ui.commandPalette.addCommand({
    label: EXPORT_LABEL,
    callback: exportCallback,
  });

  window.roamAlphaAPI.ui.commandPalette.addCommand({
    label: EXPORT_PAGE_LABEL,
    callback: exportPageCallback,
  });
}

async function onunload(): Promise<void> {
  await window.roamAlphaAPI.ui.blockContextMenu.removeCommand({
    label: EXPORT_LABEL,
  });

  window.roamAlphaAPI.ui.commandPalette.removeCommand({
    label: EXPORT_LABEL,
  });

  window.roamAlphaAPI.ui.commandPalette.removeCommand({
    label: EXPORT_PAGE_LABEL,
  });
}

export default { onload, onunload };
