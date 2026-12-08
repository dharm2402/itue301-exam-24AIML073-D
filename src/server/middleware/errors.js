export function notFoundHandler(_req, res) {
  res.status(404).json({ message: "Route not found." });
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "An account or appointment already exists for that value." });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier or value." });
  }

  console.error(error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
}
