// @ts-nocheck

import { PhaseMirror } from "@phasemirror-ai/core"
import { ReadTool } from "@phasemirror-ai/core/tools"

const phasemirror = PhaseMirror.make({})

phasemirror.tool.add(ReadTool)

phasemirror.tool.add({
  name: "bash",
  schema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The command to run.",
      },
    },
    required: ["command"],
  },
  execute(input, ctx) {},
})

phasemirror.auth.add({
  provider: "openai",
  type: "api",
  value: process.env.OPENAI_API_KEY,
})

phasemirror.agent.add({
  name: "build",
  permissions: [],
  model: {
    id: "gpt-5-5",
    provider: "openai",
    variant: "xhigh",
  },
})

const sessionID = await phasemirror.session.create({
  agent: "build",
})

phasemirror.subscribe((event) => {
  console.log(event)
})

await phasemirror.session.prompt({
  sessionID,
  text: "hey what is up",
})

await phasemirror.session.prompt({
  sessionID,
  text: "what is up with this",
  files: [
    {
      mime: "image/png",
      uri: "data:image/png;base64,xxxx",
    },
  ],
})

await phasemirror.session.wait()

console.log(await phasemirror.session.messages(sessionID))
