export function notFoundHandler(_req, res) {
  res.status(404).json({ success: false, message: "Route not found." });
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === "MulterError") {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Each legal document must be 5 MB or smaller."
      : "The uploaded documents exceed the allowed upload limits.";
    return res.status(400).json({ success: false, message });
  }
  if (error.status === 400) {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ success: false, message: "Request body must contain valid JSON." });
  }
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map(({ path, message }) => ({
      field: path,
      message,
    }));
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors,
    });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "An account or appointment already exists for that value." });
  }
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path}.`,
      errors: [{ field: error.path, message: "Invalid identifier or value." }],
    });
  }

  console.error(`[api-error] ${error.message}`);
  return res.status(500).json({ success: false, message: "An unexpected server error occurred." });
}
