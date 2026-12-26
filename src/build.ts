/** Which build this is. vite.config.ts fills these in, from package.json and the last commit. */
declare const __VERSION__: string;
declare const __COMMIT__: string;

export const VERSION = __VERSION__;
/** The last commit's date and short id, such as "2026-12-26 · 0c0b012". Empty when built from a copy without git. */
export const COMMIT = __COMMIT__;
