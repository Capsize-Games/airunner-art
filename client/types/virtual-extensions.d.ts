/**
 * Ambient TypeScript declarations for `virtual:extensions` and browser APIs
 * so standalone `tsc -b` typechecking works without an external monorepo.
 */
declare module "virtual:extensions" {
  import type { FC, ReactNode } from "react";

  export const extensionRouteElements: ReactNode[];
  export const extensionProviders: FC<{ children: ReactNode }>[];
  export const extensionBottomBarItems: ReactNode;
  export function getRequestHeaders(): Record<string, string>;
}

interface FilePickerAcceptType {
  description?: string;
  accept: Record<string, string | string[]>;
}

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: FilePickerAcceptType[];
  excludeAcceptAllOption?: boolean;
}

interface FileSystemWritableFileStream extends WritableStream {
  write(data: Blob | File | string | BufferSource): Promise<void>;
  seek(position: number): Promise<void>;
  truncate(size: number): Promise<void>;
  close(): Promise<void>;
}

interface FileSystemFileHandle {
  createWritable(options?: {
    keepExistingData?: boolean;
  }): Promise<FileSystemWritableFileStream>;
}

interface Window {
  showSaveFilePicker(
    options?: SaveFilePickerOptions,
  ): Promise<FileSystemFileHandle>;
}
