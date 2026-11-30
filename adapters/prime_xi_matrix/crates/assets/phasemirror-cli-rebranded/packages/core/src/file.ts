export * as File from "./file"

import { Revert } from "@phasemirror-ai/schema/revert"

export const Diff = Revert.FileDiff
export type Diff = typeof Diff.Type
