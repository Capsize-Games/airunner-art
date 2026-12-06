import { Fragment, type ReactNode } from "react";
import type { ArtFieldName } from "./types";

export type Row = readonly [ArtFieldName, ReactNode];

/** The rows a host has not hidden, in order. */
export function Rows(
  { rows, hidden = [] }: { rows: Row[]; hidden?: readonly ArtFieldName[] },
): ReactNode {
  return rows
    .filter(([name]) => !hidden.includes(name))
    .map(([name, node]) => <Fragment key={name}>{node}</Fragment>);
}
