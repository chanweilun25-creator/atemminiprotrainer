export default {
  base: "./",
  build: {
    target: "esnext",
    rollupOptions: { output: { codeSplitting: false } },
  },
};
