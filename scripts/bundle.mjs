// Settings shared by the release build and the browser tests.
/** Parts of manim-web that go figure! never uses: video, PDF and Lottie export,
 * its own MathJax, and model loaders. Leaving them out keeps 14 MB out of the ZIP. */
const UNUSED = /^\.\/(MathJaxBundle|lottie|html2canvas|jspdf\.es\.min|purify\.es|index\.es|mp4-muxer|webm-muxer|GLTFLoader|OBJLoader|MTLLoader|STLLoader|wasm-pack-shim|compiler|renderer|global-compiler|global-renderer|esm|lib)-/;
const skip = {
  name: "skip-unused",
  setup(build) {
    build.onResolve({ filter: UNUSED }, args => /manim-web[\\/]dist/.test(args.importer) && args.kind === "dynamic-import" ? { path: args.path, namespace: "unused" } : undefined);
    build.onLoad({ filter: /.*/, namespace: "unused" }, args => ({ contents: `throw new Error("go figure! does not include ${args.path}.");` }));
  },
};
export const common = { bundle: true, target: "es2022", minify: true, legalComments: "eof", logLevel: "warning", define: { PACKAGE_VERSION: '"3.2.1"' }, plugins: [skip] };
