// Derive the panel's calls from the actual TSX, not its host allow-list. Platform
// generates paths from OpenAPI and tests freshness; the plugin need not copy it.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { panelRoutes } from '../lib/panel.js';
import { teamApiAllowed } from '../lib/team-api.js';
import { artifactStateRoute } from '../src/web/artifact-runtime.ts';

export function checkPanel(operations, contract, privateNotes) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const generated = resolve(contract, '../../apps/web/src/lib/api.gen.ts');
  const files = ts.sys.readDirectory(resolve(root, 'src/web'), ['.ts', '.tsx']);
  const program = ts.createProgram([...files, generated], { module: ts.ModuleKind.NodeNext, target: ts.ScriptTarget.ES2022,
    strict: true, jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true });
  const checker = program.getTypeChecker();
  const spec = program.getSourceFile(generated);
  assert(spec, `Missing Platform OpenAPI types at ${generated}`);
  const paths = checker.getTypeAtLocation(spec.statements.find(s => s.name?.text === 'paths'));
  const field = (type, ...names) => names.reduce((t, key) => t && checker.getTypeOfPropertyOfType(t.getNonNullableType(), key), type);
  const calls = new Set(), routes = new Set();
  const team = 'teams/*';
  const normalize = route => route.replace(/\{[^}]+\}/g, '*');
  // Resolve route constructors, local variables and template substitutions. A
  // path parameter supplied by a component has the resource of its owning view.
  function pathsFor(n, file, method, whole = true) {
    if (ts.isStringLiteralLike(n)) return [n.text];
    if (ts.isTemplateExpression(n)) {
      let values = [n.head.text];
      for (const { expression: e, literal } of n.templateSpans) {
        const dynamic = ts.isCallExpression(e) || ts.isConditionalExpression(e) || ['base', 'ctx.base', 'at', 'path'].includes(e.getText());
        const parts = dynamic ? pathsFor(e, file, method, false) : ['*'];
        values = values.flatMap(start => parts.map(part => start + part + literal.text));
      }
      return values;
    }
    if (ts.isConditionalExpression(n)) {
      // The composer sends directly on POST /loops; the other branch edits an existing draft.
      if (n.condition.getText() === 'draft') return pathsFor(whole && method === 'POST' ? n.whenFalse : n.whenTrue, file, method);
      return [n.whenTrue, n.whenFalse].flatMap(branch => pathsFor(branch, file, method));
    }
    if (ts.isCallExpression(n)) {
      if (['encodeURIComponent', 'encoded'].includes(n.expression.text)) return ['*'];
      const fn = checker.getSymbolAtLocation(n.expression)?.valueDeclaration?.initializer;
      assert(fn && ts.isArrowFunction(fn), `Unknown panel URL builder ${n.getText()}`);
      const choices = pathsFor(fn.body, file, method);
      return ['draftPath', 'loopPath'].includes(n.expression.text)
        ? choices.filter(url => url.endsWith('/*') === (n.arguments.length > 1)) : choices;
    }
    const init = checker.getSymbolAtLocation(n)?.valueDeclaration?.initializer;
    if (init) return pathsFor(init, file, method, whole);
    const bases = {
      'Artifacts.tsx': { base: `${team}/artifacts/*` },
      'LoopWorkspace.tsx': { base: team },
      'Loops.tsx': { at: `${team}/loops/*` },
      'Knowledge.tsx': { 'ctx.base': `${team}/knowledge`, path: `${team}/knowledge/documents/*` },
      'KnowledgeEdit.tsx': { base: `${team}/knowledge`, path: `${team}/knowledge/documents/*` },
    };
    const base = bases[file.split('/').at(-1)]?.[n.getText()];
    assert(base, `Resolve panel path ${n.getText()} in ${file}`);
    return [base];
  }
  const problems = new Set();
  // Frame RPCs are viewer runtime requests, not panel actions in the community OpenAPI.
  // Exercise the actual builder against both the agent inventory and the host allow-list.
  const runtime = new Set();
  function checkFrameRoute(method, path, operation) {
    const key = `${method} /${path}`;
    if (operation) assert(operations[`artifact.state.${operation}`].routes.map(normalize).includes(key), key);
    else assert.equal(key, `DELETE /${team}/artifacts/*/state/*`);
    assert(teamApiAllowed(method, path.replaceAll('*', 'id')), `Host blocks ${key}`);
    runtime.add(key);
  }
  function inspect(n, method, url) {
    const key = `${method} /${url}`;
    const location = `${n.getSourceFile().fileName.split('/').at(-1)}:${n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1} ${key}`;
    const apiPath = paths.getProperties().find(p => normalize(p.name) === `/${url}`);
    const op = apiPath && field(paths, apiPath.name, method.toLowerCase());
    assert(op && field(op,'responses'), `Undocumented panel request: ${location}`);
    const actual = url.replace(/\/versions\/\*/, '/versions/1').replace(/\/loops\/\*\/\*$/, '/loops/id/claim').replaceAll('*','id');
    assert(teamApiAllowed(method, actual), `Host blocks ${location}`);
    routes.add(key);
    const options = n.arguments[2] && checker.getTypeAtLocation(n.arguments[2]);
    for (const arg of ['query','body']) {
      const supplied = field(options, arg)?.getNonNullableType();
      const expected = arg === 'query' ? field(op,'parameters','query') : field(op,'requestBody','content','application/json');
      if (arg === 'body' && key === normalize(privateNotes.route)) {
        assert(supplied && expected && checker.isTypeAssignableTo(supplied, expected), 'Align private note actions with WorkNotesInput');
      }
      for (const prop of expected?.getNonNullableType().getProperties() ?? []) {
        if (!(prop.flags & ts.SymbolFlags.Optional) && !supplied?.getProperty(prop.name)) problems.add(`${location}: missing ${arg}.${prop.name}`);
      }
      for (const prop of supplied?.getProperties() ?? []) {
        const target = field(expected, prop.name);
        if (!target) problems.add(`${location}: unknown ${arg}.${prop.name}`);
        else if (arg === 'body' && !checker.isTypeAssignableTo(field(supplied, prop.name), target)) problems.add(`${location}: incompatible ${arg}.${prop.name}`);
      }
    }
    const responses = field(op,'responses');
    const code = responses.getProperties().find(p => /^2\d\d$/.test(p.name));
    const result = code && field(responses, code.name, 'content','application/json');
    const view = n.typeArguments?.[0] && checker.getTypeFromTypeNode(n.typeArguments[0]);
    if (view && (!result || !checker.isTypeAssignableTo(result, view))) {
      const mismatch = view.getProperties().filter(p => !field(result,p.name) || !checker.isTypeAssignableTo(field(result,p.name),field(view,p.name)));
      problems.add(`${location}: incompatible result ${mismatch.map(p => p.name)}`);
    }
    if (key === `PATCH /${team}/knowledge/documents/*`) for (const prop of field(options,'body').getProperties()) calls.add('patch.'+prop.name);
  }
  function visit(n) {
    if (ts.isCallExpression(n)) {
      const exp = n.expression;
      const file = n.getSourceFile().fileName;
      const name = exp.expression?.text === 'api' ? exp.name.text : file.endsWith('/api.ts') && exp.text === 'team' ? 'team' : '';
      if (name) calls.add(name === 'here' ? n.arguments[2].kind === ts.SyntaxKind.NullKeyword ? 'uninstall' : 'track' : name);
      if (name === 'team') {
        const method = n.arguments[0].text;
        if (file.endsWith('/Artifacts.tsx') && n.arguments[1].getText() === 'route.path') {
          assert.equal(n.arguments[0].getText(), 'route.method');
          const builder = checker.getSymbolAtLocation(n.arguments[1].expression).valueDeclaration.initializer;
          assert.equal(builder.expression.text, 'artifactStateRoute');
          const [base] = pathsFor(builder.arguments[0], file, 'GET');
          for (const [op, action] of [['get', 'get'], ['set', 'put'], ['delete', null], ['query', 'query']]) {
            const route = artifactStateRoute(base, { op, path: 'record', collection: 'items', data: {} }, 7);
            assert.equal(route.query.version, '7');
            checkFrameRoute(route.method, route.path.replace(/\/record$/, '/*'), action);
          }
          return;
        }
        const urls = pathsFor(n.arguments[1], file, method);
        if (file.endsWith('/Artifacts.tsx') && urls.length === 1 && urls[0].endsWith('/state:dictionary')) {
          checkFrameRoute(method, urls[0], 'dictionary');
          return;
        }
        assert(urls.length, `Check panel request ${n.getText()}`);
        for (const url of urls) inspect(n, method, url.replace(/\/loops\/\*\/claim$/, '/loops/*/*'));
      }
    }
    ts.forEachChild(n, visit);
  }
  files.forEach(file => visit(program.getSourceFile(file)));
  assert.equal(runtime.size, 5, 'Restore the frame dictionary and four viewer state requests');
  // Files and local installs use a dedicated host endpoint rather than team-api.
  // Every other route must occur in the actual TSX requests, in both directions.
  const dedicated = {
    'team.list': 'state', 'team.status': 'state', 'admin.usage.read': 'teamUsage', 'admin.catalogue.read': 'catalog',
    'artifact.list': 'artifacts', 'artifact.view_url': 'artifactView', 'knowledge.attach': 'attachKnowledge',
    'skill.install': 'track', 'skill.uninstall': 'uninstall', 'skill.publish': 'shareSkill',
    'skill.installation.record': 'track', 'skill.installation.clear': 'uninstall',
  };
  const host = panelRoutes({}, {}).map(r => r.path.split('/').at(-1));
  for (const name of ['team-api','state','team-usage','catalog','team-artifacts','artifact-view','knowledge-attach','here','share-skill','knowledge-files']) {
    assert(host.includes(name), `Register the panel host endpoint ${name}`);
  }
  for (const name of ['knowledgeFiles','patch.folderId','patch.title','searchKnowledge']) assert(calls.has(name), `Restore the panel call ${name}`);
  for (const id of ['admin.member.list', 'team.members', 'knowledge.move', 'knowledge.rename']) {
    assert.equal(operations[id]?.panel, id, `Declare panel ${id} even when another action shares its route`);
  }
  assert.equal(privateNotes.panel, "my-notes");
  const expected = new Set([normalize(privateNotes.route)]);
  for (const [id, op] of Object.entries(operations)) {
    if (op.panel.startsWith('-')) continue;
    assert.equal(op.panel, id, `Use the operation id for panel ${id}`);
    if (dedicated[id]) {
      assert(calls.has(dedicated[id]), `${id}: restore panel call ${dedicated[id]}`);
      continue;
    }
    for (const route of op.routes) {
      if (id === 'knowledge.read' && route.includes('/attachments/')) continue;
      expected.add(normalize(route));
    }
  }
  for (const id of Object.keys(dedicated)) assert.equal(operations[id]?.panel, id, `Declare panel ${id}`);
  for (const key of expected) if (!routes.has(key)) problems.add(`Missing panel request: ${key}`);
  for (const key of routes) if (!expected.has(key)) problems.add(`Declare the panel request in api/agent-operations.json: ${key}`);
  if (problems.size) throw Error([...problems].join('\n'));
}
