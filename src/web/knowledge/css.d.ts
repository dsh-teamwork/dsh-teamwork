/** A stylesheet, imported as its text (scripts/build-web.mjs loads `.css` as text). */
declare module '*.css' {
  const text: string;
  export default text;
}
