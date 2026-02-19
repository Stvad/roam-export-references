import type { RoamBlock, ExportData } from "./types";
import {
  isPage,
  getPageByUid,
  getBlockByUid,
  findBacklinks,
} from "./queries";
import { formatExport } from "./markdown";

export async function exportWithReferences(uid: string): Promise<void> {
  const targetIsPage = isPage(uid);

  let exportData: ExportData;

  if (targetIsPage) {
    const page = getPageByUid(uid);
    if (!page) {
      console.error("roam-export-references: isPage=true but getPageByUid returned null for", uid);
      showToast("Could not find page data");
      return;
    }

    const backlinks = findBacklinks(uid);
    const backlinksByPage = groupAndEnrichBacklinks(backlinks);

    exportData = {
      title: page.title,
      contentBlocks: page.children || [],
      backlinksByPage,
    };
  } else {
    const block = getBlockByUid(uid);
    if (!block) {
      console.error("roam-export-references: isPage=false but getBlockByUid returned null for", uid);
      showToast("Could not find block data for UID: " + uid);
      return;
    }

    const backlinks = findBacklinks(uid);
    const backlinksByPage = groupAndEnrichBacklinks(backlinks);

    exportData = {
      blockText: block.string,
      contentBlocks: block.children || [],
      backlinksByPage,
    };
  }

  const markdown = formatExport(exportData);

  try {
    await navigator.clipboard.writeText(markdown);
    showToast("Exported to clipboard!");
  } catch (err) {
    console.error("roam-export-references: Failed to copy to clipboard", err);
    showToast("Failed to copy to clipboard");
  }
}

function groupAndEnrichBacklinks(
  backlinks: ReturnType<typeof findBacklinks>
): Map<string, { pageTitle: string; blocks: RoamBlock[] }> {
  const grouped = new Map<string, { pageTitle: string; blocks: RoamBlock[] }>();

  for (const bl of backlinks) {
    if (!grouped.has(bl.pageUid)) {
      grouped.set(bl.pageUid, { pageTitle: bl.pageTitle, blocks: [] });
    }

    const fullBlock = getBlockByUid(bl.blockUid);
    if (fullBlock) {
      grouped.get(bl.pageUid)!.blocks.push(fullBlock);
    }
  }

  for (const [, value] of grouped) {
    value.blocks.sort((a, b) => a.order - b.order);
  }

  return grouped;
}

function showToast(message: string): void {
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 20px; right: 20px; z-index: 10000;
    background: #333; color: #fff; padding: 12px 20px;
    border-radius: 6px; font-size: 14px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    transition: opacity 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}
