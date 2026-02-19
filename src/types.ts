export interface RoamBlock {
  string: string;
  uid: string;
  order: number;
  heading?: number;
  children?: RoamBlock[];
  "view-type"?: "bullet" | "numbered" | "document";
}

export interface RoamPage {
  title: string;
  uid: string;
  children?: RoamBlock[];
  "view-type"?: "bullet" | "numbered" | "document";
}

export interface BacklinkResult {
  blockUid: string;
  blockString: string;
  pageTitle: string;
  pageUid: string;
}

export interface BlockContext {
  "block-uid"?: string;
  "page-uid"?: string;
  "window-id"?: string;
  "block-string"?: string;
}

export interface ExportData {
  title?: string;
  blockText?: string;
  contentBlocks: RoamBlock[];
  backlinksByPage: Map<string, { pageTitle: string; blocks: RoamBlock[] }>;
}

declare global {
  interface Window {
    roamAlphaAPI: {
      q: (query: string, ...inputs: any[]) => any[][];
      pull: (pattern: string, id: any) => any;
      ui: {
        commandPalette: {
          addCommand: (cmd: { label: string; callback: () => void }) => void;
          removeCommand: (cmd: { label: string }) => void;
        };
        blockContextMenu: {
          addCommand: (cmd: {
            label: string;
            callback: (context: BlockContext) => void;
          }) => Promise<void>;
          removeCommand: (cmd: { label: string }) => Promise<void>;
        };
        getFocusedBlock: () => { "block-uid": string } | null;
        mainWindow: {
          getOpenPageOrBlockUid: () => Promise<string | null>;
        };
      };
    };
  }
}
