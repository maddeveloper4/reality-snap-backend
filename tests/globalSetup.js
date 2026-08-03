const { execFile } = require('child_process');
const path = require('path');
const { promisify } = require('util');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Must stay async: a synchronous spawn blocks this process's event loop for the
// whole seed, which starves mongodb-memory-server's supervision of the mongod
// child and the seed's connection is reset mid-run.
const execFileAsync = promisify(execFile);

/**
 * Spins up a disposable in-memory MongoDB for the test run and seeds it, so the
 * suite never reads or writes a shared/developer database. The URI is published
 * on process.env for the workers (forked after this hook) and stashed on the
 * global so globalTeardown can stop the instance.
 */
module.exports = async () => {
  const mongo = await MongoMemoryServer.create({ instance: { dbName: 'realestate_test' } });
  const uri = mongo.getUri();

  process.env.MONGODB_URI = uri;
  process.env.NODE_ENV = 'test';
  globalThis.__MONGO_INSTANCE__ = mongo;

  // The suite signs in as the demo admin, so the fixtures must exist.
  await execFileAsync('node', [path.join(__dirname, '..', 'src', 'seed.js')], {
    env: { ...process.env, MONGODB_URI: uri, NODE_ENV: 'test' },
  });
};
