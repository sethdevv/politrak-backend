const { v4: uuidv4 } = require("uuid");

const db = {
  users: [],
  politicians: [],
  contributions: [],
  ratings: [],
  reports: [],
};

module.exports = { db, uuidv4 };