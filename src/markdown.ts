import type { RoamBlock, ExportData } from "./types";

export function blocksToMarkdown(blocks: RoamBlock[], depth: number = 0): string {
  const lines: string[] = [];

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

export function formatExport(data: ExportData): string {
  const sections: string[] = [];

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
