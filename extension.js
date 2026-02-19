// src/queries.ts
function normalizeChildren(children) {
  if (!children || !Array.isArray(children)) return [];
  return children.map((child) => ({
    string: child[":block/string"] || "",
    uid: child[":block/uid"] || "",
    order: child[":block/order"] ?? 0,
    heading: child[":block/heading"],
    children: normalizeChildren(child[":block/children"]),
    "view-type": child[":children/view-type"]
  })).sort((a, b) => a.order - b.order);
}
function isPage(uid) {
  const result = window.roamAlphaAPI.pull(
    "[:node/title :block/string]",
    [":block/uid", uid]
  );
  if (!result) return false;
  return ":node/title" in result;
}
function getPageByUid(uid) {
  const result = window.roamAlphaAPI.pull(
    `[:node/title :block/uid :children/view-type
      {:block/children [:block/string :block/uid :block/order :block/heading
                        :children/view-type
                        {:block/children ...}]}]`,
    [":block/uid", uid]
  );
  if (!result) return null;
  return {
    title: result[":node/title"] || "",
    uid: result[":block/uid"] || uid,
    children: normalizeChildren(result[":block/children"]),
    "view-type": result[":children/view-type"]
  };
}
function getBlockByUid(uid) {
  const result = window.roamAlphaAPI.pull(
    `[:block/string :block/uid :block/order :block/heading :children/view-type
      {:block/children [:block/string :block/uid :block/order :block/heading
                        :children/view-type
                        {:block/children ...}]}]`,
    [":block/uid", uid]
  );
  if (!result) return null;
  return {
    string: result[":block/string"] || "",
    uid: result[":block/uid"] || uid,
    order: result[":block/order"] ?? 0,
    heading: result[":block/heading"],
    children: normalizeChildren(result[":block/children"]),
    "view-type": result[":children/view-type"]
  };
}
function findBacklinks(targetUid) {
  const results = window.roamAlphaAPI.q(
    `[:find ?ref-uid ?ref-string ?page-title ?page-uid
      :where
      [?target :block/uid "${targetUid}"]
      [?ref :block/refs ?target]
      [?ref :block/uid ?ref-uid]
      [?ref :block/string ?ref-string]
      [?ref :block/page ?page]
      [?page :node/title ?page-title]
      [?page :block/uid ?page-uid]]`
  );
  return (results || []).map(
    ([blockUid, blockString, pageTitle, pageUid]) => ({
      blockUid,
      blockString,
      pageTitle,
      pageUid
    })
  );
}

// src/markdown.ts
function blocksToMarkdown(blocks, depth = 0) {
  const lines = [];
  for (const block of blocks) {
    const indent = "  ".repeat(depth);
    const text = block.string || "";
    const blockLines = text.split("\n");
    lines.push(`${indent}- ${blockLines[0]}`);
    for (let i = 1; i < blockLines.length; i++) {
      lines.push(`${indent}  ${blockLines[i]}`);
    }
    if (block.children && block.children.length > 0) {
      lines.push(blocksToMarkdown(block.children, depth + 1));
    }
  }
  return lines.join("\n");
}
function formatExport(data) {
  const sections = [];
  if (data.title) {
    sections.push(`# ${data.title}`);
  } else if (data.blockText) {
    sections.push(`# ${data.blockText}`);
  }
  sections.push("");
  if (data.contentBlocks.length > 0) {
    sections.push(blocksToMarkdown(data.contentBlocks));
    sections.push("");
  }
  if (data.backlinksByPage.size > 0) {
    sections.push("## Backlinks");
    sections.push("");
    for (const [, { pageTitle, blocks }] of data.backlinksByPage) {
      sections.push(`### [[${pageTitle}]]`);
      sections.push("");
      sections.push(blocksToMarkdown(blocks));
      sections.push("");
    }
  }
  return sections.join("\n").trimEnd() + "\n";
}

// src/export.ts
async function exportWithReferences(uid) {
  const targetIsPage = isPage(uid);
  let exportData;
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
      backlinksByPage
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
      backlinksByPage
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
function groupAndEnrichBacklinks(backlinks) {
  const grouped = /* @__PURE__ */ new Map();
  for (const bl of backlinks) {
    if (!grouped.has(bl.pageUid)) {
      grouped.set(bl.pageUid, { pageTitle: bl.pageTitle, blocks: [] });
    }
    const fullBlock = getBlockByUid(bl.blockUid);
    if (fullBlock) {
      grouped.get(bl.pageUid).blocks.push(fullBlock);
    }
  }
  for (const [, value] of grouped) {
    value.blocks.sort((a, b) => a.order - b.order);
  }
  return grouped;
}
function showToast(message) {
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
  }, 2e3);
}

// src/index.ts
var EXPORT_LABEL = "Export with References";
var EXPORT_PAGE_LABEL = "Export Page with References";
function getBlockUidFromContext(block) {
  const uid = block?.["block-uid"];
  if (typeof uid === "string" && uid.trim().length > 0) {
    return uid.trim();
  }
  return "";
}
function getFocusedBlockUid() {
  try {
    const focused = window.roamAlphaAPI.ui.getFocusedBlock?.();
    const uid = focused?.["block-uid"];
    return uid || null;
  } catch {
    return null;
  }
}
async function getCurrentPageUid() {
  try {
    const uid = await window.roamAlphaAPI.ui.mainWindow.getOpenPageOrBlockUid?.();
    return uid || null;
  } catch {
    return null;
  }
}
async function contextMenuCallback(blockContext) {
  const uid = getBlockUidFromContext(blockContext);
  if (!uid) {
    console.warn("roam-export-references: Could not determine block UID from context menu");
    return;
  }
  await exportWithReferences(uid);
}
async function exportCallback() {
  const uid = getFocusedBlockUid() || await getCurrentPageUid();
  if (!uid) {
    console.warn("roam-export-references: No page or block in focus");
    return;
  }
  await exportWithReferences(uid);
}
async function exportPageCallback() {
  const uid = await getCurrentPageUid();
  if (!uid) {
    console.warn("roam-export-references: No page in focus");
    return;
  }
  await exportWithReferences(uid);
}
async function onload() {
  await window.roamAlphaAPI.ui.blockContextMenu.addCommand({
    label: EXPORT_LABEL,
    callback: contextMenuCallback
  });
  window.roamAlphaAPI.ui.commandPalette.addCommand({
    label: EXPORT_LABEL,
    callback: exportCallback
  });
  window.roamAlphaAPI.ui.commandPalette.addCommand({
    label: EXPORT_PAGE_LABEL,
    callback: exportPageCallback
  });
}
async function onunload() {
  await window.roamAlphaAPI.ui.blockContextMenu.removeCommand({
    label: EXPORT_LABEL
  });
  window.roamAlphaAPI.ui.commandPalette.removeCommand({
    label: EXPORT_LABEL
  });
  window.roamAlphaAPI.ui.commandPalette.removeCommand({
    label: EXPORT_PAGE_LABEL
  });
}
var index_default = { onload, onunload };
export {
  index_default as default
};
