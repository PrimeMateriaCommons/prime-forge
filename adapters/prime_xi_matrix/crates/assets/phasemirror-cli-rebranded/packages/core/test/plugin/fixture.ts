import { AgentV2 } from "@phasemirror-ai/core/agent"
import { AISDK } from "@phasemirror-ai/core/aisdk"
import { Catalog } from "@phasemirror-ai/core/catalog"
import { CommandV2 } from "@phasemirror-ai/core/command"
import { Credential } from "@phasemirror-ai/core/credential"
import { AppNodeBuilder } from "@phasemirror-ai/core/effect/app-node-builder"
import { LayerNodePlatform } from "@phasemirror-ai/core/effect/app-node-platform"
import { LayerNode } from "@phasemirror-ai/core/effect/layer-node"
import { EventV2 } from "@phasemirror-ai/core/event"
import { FileSystem } from "@phasemirror-ai/core/filesystem"
import { FSUtil } from "@phasemirror-ai/core/fs-util"
import { Integration } from "@phasemirror-ai/core/integration"
import { Location } from "@phasemirror-ai/core/location"
import { Npm } from "@phasemirror-ai/core/npm"
import { PluginV2 } from "@phasemirror-ai/core/plugin"
import { Reference } from "@phasemirror-ai/core/reference"
import { SkillV2 } from "@phasemirror-ai/core/skill"
import { Effect, Layer } from "effect"
import { tempLocationLayer } from "../fixture/location"

const npmLayer = Layer.succeed(
  Npm.Service,
  Npm.Service.of({
    add: () => Effect.succeed({ directory: "", entrypoint: undefined }),
    install: () => Effect.void,
    which: () => Effect.succeed(undefined),
  }),
)

export const PluginTestLayer = AppNodeBuilder.build(
  LayerNode.group([
    FileSystem.node,
    FSUtil.node,
    Location.node,
    Npm.node,
    Credential.node,
    EventV2.node,
    LayerNodePlatform.httpClient,
    PluginV2.node,
    AgentV2.node,
    AISDK.node,
    Catalog.node,
    CommandV2.node,
    Integration.node,
    Reference.node,
    SkillV2.node,
  ]),
  [
    [Location.node, tempLocationLayer],
    [Npm.node, npmLayer],
  ],
)
