import "@testing-library/jest-dom";

// jsdom has no canvas implementation; the block world skips itself when
// getContext returns null, so stub it to avoid "not implemented" noise.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
