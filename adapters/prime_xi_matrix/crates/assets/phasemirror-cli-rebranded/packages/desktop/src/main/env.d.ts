interface ImportMetaEnv {
  readonly OPENCODE_CHANNEL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module "virtual:phasemirror-server" {
  export namespace Server {
    export const listen: typeof import("../../../phasemirror/dist/types/src/node").Server.listen
    export type Listener = import("../../../phasemirror/dist/types/src/node").Server.Listener
  }
  export namespace Config {
    export const get: typeof import("../../../phasemirror/dist/types/src/node").Config.get
    export type Info = import("../../../phasemirror/dist/types/src/node").Config.Info
  }
  export const bootstrap: typeof import("../../../phasemirror/dist/types/src/node").bootstrap
}
