import { run as runTui, type TuiInput } from "@phasemirror-ai/tui"
import { Global } from "@phasemirror-ai/core/global"
import { AppNodeBuilder } from "@phasemirror-ai/core/effect/app-node-builder"
import { Effect } from "effect"

export function run(input: TuiInput) {
  return runTui(input).pipe(Effect.provide(AppNodeBuilder.build(Global.node)))
}
