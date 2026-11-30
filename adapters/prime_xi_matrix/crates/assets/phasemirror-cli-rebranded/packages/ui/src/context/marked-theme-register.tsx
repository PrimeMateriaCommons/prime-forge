import { registerCustomTheme } from "@pierre/diffs"
import { PhaseMirrorTheme } from "./marked-theme"

let registered = false

export function registerPhaseMirrorTheme() {
  if (registered) return
  registered = true
  registerCustomTheme("PhaseMirror", () => Promise.resolve(PhaseMirrorTheme))
}
