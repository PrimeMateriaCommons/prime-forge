/// <reference path="../markdown.d.ts" />

export * as SkillPlugin from "./skill"

import { define } from "./internal"
import { Effect } from "effect"
import { AbsolutePath } from "../schema"
import { SkillV2 } from "../skill"
import customizeOpencodeContent from "./skill/customize-phasemirror.md" with { type: "text" }

export const CustomizeOpencodeContent = customizeOpencodeContent

export const Plugin = define({
  id: "skill",
  effect: Effect.fn(function* (ctx) {
    yield* ctx.skill.transform((draft) => {
      draft.source(
        SkillV2.EmbeddedSource.make({
          type: "embedded",
          skill: SkillV2.Info.make({
            name: "customize-phasemirror",
            description:
              "Use ONLY when the user is editing or creating phasemirror's own configuration: phasemirror.json, phasemirror.jsonc, files under .phasemirror/, or files under ~/.config/phasemirror/. Also use when creating or fixing phasemirror agents, subagents, commands, skills, plugins, MCP servers, or permission rules. Do not use for the user's own application code, or for any project that is not configuring phasemirror itself.",
            location: AbsolutePath.make("/builtin/customize-phasemirror.md"),
            content: CustomizeOpencodeContent,
          }),
        }),
      )
    })
  }),
})
