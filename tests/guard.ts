if (process.env.DATABASE_URL !== "postgresql://postgres:fixture@127.0.0.1:15439/chronis_test")
  throw Error("Use the dedicated loopback chronis_test database");
