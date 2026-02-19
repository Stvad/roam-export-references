import type { RoamBlock, RoamPage, BacklinkResult } from "./types";

function normalizeChildren(children: any[] | undefined): RoamBlock[] {
  if (!children || !Array.isArray(children)) return [];

  return children
    .map((child: any) => ({
      string: child[":block/string"] || "",
      uid: child[":block/uid"] || "",
      order: child[":block/order"] ?? 0,
      heading: child[":block/heading"],
      children: normalizeChildren(child[":block/children"]),
      "view-type": child[":children/view-type"],
    }))
    .sort((a, b) => a.order - b.order);
}

export function isPage(uid: string): boolean {
  const result = window.roamAlphaAPI.pull(
    "[:node/title :block/string]",
    [":block/uid", uid]
  );
  if (!result) return false;
  // A page has :node/title; a block has :block/string but no :node/title
  return ":node/title" in result;
}

export function getPageByUid(uid: string): RoamPage | null {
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
    "view-type": result[":children/view-type"],
  };
}

export function getBlockByUid(uid: string): RoamBlock | null {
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
    "view-type": result[":children/view-type"],
  };
}

export function findBacklinks(targetUid: string): BacklinkResult[] {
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
    ([blockUid, blockString, pageTitle, pageUid]: any[]) => ({
      blockUid,
      blockString,
      pageTitle,
      pageUid,
    })
  );
}
