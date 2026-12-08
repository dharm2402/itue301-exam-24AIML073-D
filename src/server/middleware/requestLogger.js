export function requestLogger(req, res, next) {
  const startedAt = performance.now();
  res.on("finish", () => {
    const elapsedMs = (performance.now() - startedAt).toFixed(1);
    console.info(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${elapsedMs} ms]`);
  });
  next();
}
