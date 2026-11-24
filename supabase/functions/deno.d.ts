/**
 * Ambient TypeScript declarations for Supabase Edge Functions (Deno Runtime).
 *
 * Maps Deno URL imports (`https://esm.sh/@supabase/supabase-js@2.48.1`) to the
 * workspace's installed `@supabase/supabase-js` package types and declares the
 * `Deno` runtime globals used by our Edge Functions so VS Code's built-in
 * TypeScript language server (`tsserver`) resolves them without errors.
 */

declare module 'https://esm.sh/@supabase/supabase-js@2.48.1' {
  export * from '@supabase/supabase-js';
}

declare module 'https://esm.sh/pdf-lib@1.17.1' {
  export * from 'pdf-lib';
}

interface SubtleCrypto {
  timingSafeEqual(a: BufferSource, b: BufferSource): boolean;
}

declare namespace Deno {
  export interface Env {
    get(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
    has(key: string): boolean;
    toObject(): Record<string, string>;
  }

  export const env: Env;

  export interface ServeHandlerInfo {
    remoteAddr: {
      transport: 'tcp' | 'udp';
      hostname: string;
      port: number;
    };
  }

  export type ServeHandler = (
    request: Request,
    info: ServeHandlerInfo,
  ) => Response | Promise<Response>;

  export function serve(handler: ServeHandler): void;
  export function serve(
    options: { port?: number; hostname?: string; signal?: AbortSignal },
    handler: ServeHandler,
  ): void;
}
