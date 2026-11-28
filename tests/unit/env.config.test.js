const { execFileSync } = require('child_process');

const probe = `
  const env = require('./src/config/env');
  const config = require('./src/config/database')[env.nodeEnv];
  process.stdout.write(JSON.stringify({
    databaseName: env.db.name,
    usesDatabaseUrl: config.use_env_variable === 'DATABASE_URL',
    sslRequired: config.dialectOptions && config.dialectOptions.ssl.require,
  }));
`;

function readConfig(nodeEnv) {
  const output = execFileSync(process.execPath, ['-e', probe], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: nodeEnv,
      DATABASE_URL: 'postgresql://test-user:test-password@127.0.0.1:5432/deployprep',
      DB_HOST: '',
      DB_PORT: '',
      DB_NAME: '',
      DB_USER: '',
      DB_PASSWORD: '',
      DB_SSL: 'true',
    },
  });
  return JSON.parse(output);
}

test('DATABASE_URL replaces DB fields and enables TLS when configured', () => {
  expect(readConfig('production')).toEqual({
    databaseName: 'deployprep',
    usesDatabaseUrl: true,
    sslRequired: true,
  });
});

test('test mode uses a separate database when configured with DATABASE_URL', () => {
  expect(readConfig('test').databaseName).toBe('deployprep_test');
});
