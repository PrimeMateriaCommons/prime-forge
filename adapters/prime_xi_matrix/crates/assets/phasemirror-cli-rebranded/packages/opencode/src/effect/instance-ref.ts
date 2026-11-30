import { Context } from "effect"
import type { InstanceContext } from "@/project/instance-context"
import type { WorkspaceV2 } from "@phasemirror-ai/core/workspace"

export const InstanceRef = Context.Reference<InstanceContext | undefined>("~phasemirror/InstanceRef", {
  defaultValue: () => undefined,
})

export const WorkspaceRef = Context.Reference<WorkspaceV2.ID | undefined>("~phasemirror/WorkspaceRef", {
  defaultValue: () => undefined,
})
