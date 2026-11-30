const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';

const router = require('../src/shared/routing/api-router');
const { openApiSpec } = require('../src/shared/docs/swagger-ui-handler');
const { collectRoutes } = require('../src/shared/docs/openapi-route-coverage');

test('OpenAPI documenta todos los métodos y rutas Express registrados', () => {
  const routes = collectRoutes(router);
  const missing = routes.filter(({ path, method }) => !openApiSpec.paths[path]?.[method]);
  const routeKeys = new Set(routes.map(({ path, method }) => `${method} ${path}`));
  const stale = Object.entries(openApiSpec.paths).flatMap(([path, pathItem]) =>
    Object.keys(pathItem)
      .filter((method) => ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(method))
      .filter((method) => !routeKeys.has(`${method} ${path}`))
      .map((method) => `${method.toUpperCase()} ${path}`)
  );

  assert.deepEqual(missing, [], `Rutas fuera de OpenAPI: ${missing.map(({ method, path }) => `${method.toUpperCase()} ${path}`).join(', ')}`);
  assert.deepEqual(stale, [], `Operaciones OpenAPI sin ruta registrada: ${stale.join(', ')}`);
  assert.ok(openApiSpec.components.securitySchemes.bearerAuth);

  for (const { path, method, secured } of routes) {
    const operation = openApiSpec.paths[path][method];
    assert.ok(operation.summary, `Falta summary en ${method.toUpperCase()} ${path}`);
    assert.ok(operation.tags?.length, `Falta tag en ${method.toUpperCase()} ${path}`);
    assert.ok(operation.responses && Object.keys(operation.responses).length, `Falta responses en ${method.toUpperCase()} ${path}`);
    if (secured) assert.deepEqual(operation.security, [{ bearerAuth: [] }], `Falta bearerAuth en ${method.toUpperCase()} ${path}`);

    const pathParams = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    for (const name of pathParams) {
      assert.ok(operation.parameters?.some((parameter) => parameter.in === 'path' && parameter.name === name), `Falta path parameter ${name} en ${method.toUpperCase()} ${path}`);
    }
    const declaredPathParameters = (operation.parameters || []).filter((parameter) => parameter.in === 'path');
    assert.equal(new Set(declaredPathParameters.map((parameter) => parameter.name)).size, declaredPathParameters.length, `Parámetros duplicados en ${method.toUpperCase()} ${path}`);
  }
});
