const HttpError = require("./HttpError");

const renderErrorHandler = (err, res) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: "Váratlan szerverhiba történt." });
};

module.exports = renderErrorHandler;
