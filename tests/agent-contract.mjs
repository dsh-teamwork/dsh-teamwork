// Run after pnpm build. Inspect local tool registrations and help; never sign in or execute a team command.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { checkPanel } from './panel-contract.mjs';
import { agentPolicy } from '../lib/agent-policy.js';
import { registerArtifactTool } from '../lib/artifact-tool.js';
import { registerTeamTool, registerKnowledgeTool } from '../lib/knowledge-tool.js';
import { registerLoopTool } from '../lib/loop-tool.js';
import { skillActionParameters } from '../lib/skill-actions.js';
import { allowsPageAction } from '../lib/skill-service.js';
import { TEAM_COMMANDS, parse } from '../lib/team-commands.js';

const root = new URL('../', import.meta.url);
const source = path => ts.createSourceFile(path, readFileSync(new URL(path, root), 'utf8'), ts.ScriptTarget.Latest);
const sorted = values => [...new Set(values)].sort();
function compare(label, actual, expected) {
  try { assert.deepEqual(actual, expected); }
  catch (e) { throw new Error(`${label}: align the implementation and api/agent-operations.json.\n${e.message}`); }
}

// One shared action schema per tool. Keep nested validation, not human-facing descriptions.
function inputs(name, schema, actions) {
  schema = JSON.parse(JSON.stringify(schema, (key, value) => key === 'description' ? undefined : value));
  const { action, ...fields } = schema.properties;
  compare(`${name} schema`, { ...schema, properties: { action } }, {
    type: 'object', required: ['action'], additionalProperties: false,
    properties: { action: { type: 'string', enum: action.enum } },
  });
  actions.push(...action.enum);
  return fields;
}
const native = {}, nativeActions = [], memberActions = [], taskActions = [];
const ctx = { on() {}, effect: start => start(), tools: { register(tool) {
  assert(tool.name.startsWith('teamwork_') && typeof tool.execute === 'function');
  const name = tool.name.slice('teamwork_'.length), actions = [];
  native[name] = inputs(name, tool.parameters, actions);
  nativeActions.push(...actions.map(action => `${name}.${action}`));
} } };
const registrars = [registerTeamTool, registerArtifactTool, registerKnowledgeTool, registerLoopTool];
for (const register of registrars) register(ctx, { client: {} });
const registrations = [];
walk(source('src/index.ts'), n => {
  if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text.startsWith('register') &&
      n.expression.text.endsWith('Tool')) registrations.push(n.expression.text);
});
compare('native registrations', sorted(registrations), sorted(registrars.map(register => register.name)));
const task = inputs('task', skillActionParameters(false), memberActions);
const admin = inputs('admin', skillActionParameters(true), taskActions);
for (const [key, field] of Object.entries(task)) {
  assert(key in admin, `Administrators lost task input ${key}`);
  if (isDeepStrictEqual(field, admin[key])) delete admin[key];
}

// Read command signatures from the shipped help, including wrapped optional arguments.
const local = new Set(['login', 'logout', 'connect', 'disconnect', 'dsh', 'skill export']);
const home = mkdtempSync(join(tmpdir(), 'teamwork-contract-'));
let help, skill;
try {
  const run = (...argv) => execFileSync(process.execPath, [
    '--import', 'data:text/javascript,delete%20globalThis.fetch', fileURLToPath(new URL('cli/dist/teamwork.js', root)), ...argv,
  ], { encoding: 'utf8', env: { ...process.env, DSH_TEAMWORK_HOME: home } });
  help = run('--help');
  run('skill', 'export', home);
  skill = readFileSync(join(home, 'teamwork', 'SKILL.md'), 'utf8');
} finally { rmSync(home, { recursive: true, force: true }); }
const cli = {};
let current;
for (const line of help.split('\n')) {
  if (current && line.trimStart().startsWith('[--')) cli[current] += ` ${line.trim()}`;
  else if (/^  [a-z]/.test(line)) {
    const tokens = line.trim().split(/\s{2,}/)[0].split(' ');
    const command = [];
    while (tokens.length && /^[a-z][a-z-]*$/.test(tokens[0])) command.push(tokens.shift());
    current = command.join(' ');
    if (local.has(current)) { current = undefined; continue; }
    assert(!Object.hasOwn(cli, current), `Duplicate CLI help: ${current}`);
    cli[current] = tokens.join(' ');
  }
}

// Help alone would miss a new dispatch branch. Read the command switches, subcommand
// comparisons and flag accesses, including helpers taking flags. No source text matching.
function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, child => walk(child, visit));
}
function choices(node, variable) {
  const names = new Set();
  walk(node, n => {
    if (ts.isBinaryExpression(n) && n.left.text === variable && ts.isStringLiteral(n.right) &&
        [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(n.operatorToken.kind)) names.add(n.right.text);
    if (ts.isSwitchStatement(n) && n.expression.text === variable) {
      for (const c of n.caseBlock.clauses) if (ts.isCaseClause(c)) names.add(c.expression.text);
    }
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'includes' &&
        ts.isArrayLiteralExpression(n.expression.expression)) {
      const arg = n.arguments[0];
      if (arg?.text === variable || (arg && ts.isBinaryExpression(arg) && arg.left.text === variable)) {
        for (const value of n.expression.expression.elements) names.add(value.text);
      }
    }
  });
  return names;
}
function flagsUsed(node, helpers, visited = new Set()) {
  const flags = [];
  walk(node, n => {
    if (ts.isPropertyAccessExpression(n) && n.expression.text === 'flags') flags.push(n.name.text);
    if (ts.isElementAccessExpression(n) && n.expression.text === 'flags' && ts.isStringLiteral(n.argumentExpression)) flags.push(n.argumentExpression.text);
    if (ts.isCallExpression(n) && n.arguments.some(a => a.text === 'flags')) {
      if (ts.isStringLiteral(n.arguments[1] ?? n)) flags.push(n.arguments[1].text);
      const helper = helpers.get(n.expression.text);
      if (helper && !visited.has(helper)) {
        visited.add(helper);
        flags.push(...flagsUsed(helper, helpers, visited));
      }
    }
  });
  return flags;
}
const dispatched = [];
const options = text => Array.from(text.matchAll(/--([a-z][a-z-]*)/g), m => m[1]);
for (const path of ['src/team-commands.ts', 'cli/src/main.ts']) {
  const file = source(path);
  const referenced = choices(file, 'command');
  const helpers = new Map(file.statements.filter(ts.isFunctionDeclaration).map(n => [n.name.text, n]));
  const groups = [];
  walk(file, n => {
    if (!ts.isSwitchStatement(n) || n.expression.text !== 'command') return;
    for (const branch of n.caseBlock.clauses.filter(ts.isCaseClause)) {
      const command = branch.expression.text;
      if (local.has(command)) continue;
      groups.push(command);
      const subs = choices(branch, 'sub');
      if (!subs.size) dispatched.push(command);
      for (const sub of subs) {
        const name = `${command} ${sub}`;
        if (name === 'artifact state' || name === 'loop draft') {
          for (const verb of choices(branch, 'arg')) dispatched.push(`${name} ${verb}`);
        } else if (!local.has(name)) dispatched.push(name);
      }
      const offered = Object.entries(cli).filter(([key]) => key.split(' ')[0] === command && (!subs.size || subs.has(key.split(' ')[1])))
        .flatMap(([, syntax]) => options(syntax));
      compare(`CLI ${command} options vs help`, sorted(flagsUsed(branch, helpers)), sorted(offered));
      for (const flag of sorted(offered)) {
        const bare = flag === 'everyone';
        const argv = [`--${flag}`, ...(bare ? [] : ['value'])];
        compare(`CLI ${command} --${flag}`, parse(argv), { words: [], flags: { [flag]: bare ? 'true' : 'value' } });
      }
    }
  });
  if (path === 'src/team-commands.ts') compare('CLI team routing', sorted(groups), sorted(TEAM_COMMANDS));
  for (const key of referenced) assert(local.has(key) || TEAM_COMMANDS.includes(key) || groups.includes(key),
    `CLI ${key}: dispatch new commands through the command switch and list them in --help and api/agent-operations.json`);
}
compare('CLI dispatch vs help', sorted(dispatched), sorted(Object.keys(cli)));

assert(process.argv[2], 'Pass the path to platform/api/agent-operations.json after pnpm build');
const { privateNotes, operations, pluginInputs, taskGuides, policy, mcpInputs } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
checkPanel(operations, process.argv[2], privateNotes);
const exposed = key => sorted(Object.values(operations).map(op => op[key]).filter(name => !name.startsWith('-')));
compare('native actions', sorted(nativeActions), exposed('native'));
const direct = exposed('task').filter(name => !name.includes('.'));
compare('task member actions', sorted(memberActions), direct.filter(name => !name.startsWith('admin_')));
compare('task administrator actions', sorted(taskActions), direct);
for (const [id, op] of Object.entries(operations)) {
  if (!op.task.startsWith('-') && op.task.includes('.')) compare(`${id} delegated tool`, op.task, op.native);
}
compare('CLI commands', sorted(dispatched), exposed('cli'));
compare('pluginInputs', { native, task, admin, cli }, pluginInputs);

// Updating one snapshot must not legitimize conflicting constraints on shared inputs.
const uniqueNames = new Map();
for (const [id, op] of Object.entries(operations)) {
  const flat = id.replaceAll('.', '_');
  assert(!uniqueNames.has(flat), `Ambiguous operation: ${id} and ${uniqueNames.get(flat)}`);
  uniqueNames.set(flat, id);
  const [domain, ...parts] = id.split('.');
  const action = op.op ? parts[0] : parts.join('_');
  const binding = `${domain}.${action}`;
  const names = {
    web: id, panel: id, cli: id.replaceAll('.', ' '), mcp: flat, native: binding,
    task: op.task.includes('.') ? binding : id === 'task.guide' ? 'guide' : flat,
    mobile: flat.replace(/_(.)/g, (_, letter) => letter.toUpperCase()),
  };
  for (const [key, expected] of Object.entries(names)) {
    if (!op[key].startsWith('-')) compare(`${id} ${key}`, op[key], expected);
  }
  if (op.op) {
    compare(`${id} selector`, op.op, parts.at(-1));
    assert(native[domain].op.enum.includes(op.op));
  }
}
for (const [domain, action] of [['knowledge','folder'], ['artifact','state']]) {
  const selected = Object.values(operations).filter(op => op.native === `${domain}.${action}`);
  compare(`${domain} selectors`, sorted(selected.map(op => op.op)), sorted(native[domain].op.enum));
}

const fieldsOf = id => mcpInputs[operations[id].mcp].properties;
for (const field of ['query', 'before']) {
  compare(`knowledge.search ${field}`, native.knowledge[field], fieldsOf('knowledge.search')[field]);
}
compare('task knowledge query', task.query, native.knowledge.query);
compare('document folders', native.knowledge.folders, fieldsOf('knowledge.create').folders);
compare('task document folders', task.folders, native.knowledge.folders);
compare('folder rename', native.knowledge.name, task.folders.items);
for (const [id, group, field] of [['loop.list','loop','box'], ['artifact.list','artifact','list']]) {
  const choices = fieldsOf(id)[field].enum;
  compare(`${id} native choices`, native[group][field].enum, choices);
  compare(`${id} task choices`, task[field].enum, choices);
  assert(cli[operations[id].cli].includes(`--${field} ${choices.join('|')}`), `Align CLI choices for ${id}`);
}
const { teamId, artifactId, ...queryFields } = fieldsOf('artifact.state.query');
compare('shared data query', native.artifact.query.properties, queryFields);

// A guide may delegate only the named native operations; state needs the live guide.
const pages = nativeActions.filter(name => name.startsWith('artifact.'));
const allowed = page => sorted(pages.filter(name => allowsPageAction(page, name.split('.')[1])));
compare('before any guide', allowed(undefined), []);
compare('page delegation', allowed('content'), taskGuides.page.toSorted());
compare('live page delegation', allowed('live'), [...taskGuides.page, ...taskGuides['live-pages']].sort());
compare('page operations mapped in tasks', allowed('live'), sorted(Object.values(operations)
  .filter(op => op.native.startsWith('artifact.') && !op.task.startsWith('-')).map(op => op.native)));

compare('shared agent policy', agentPolicy, policy);
assert(agentPolicy && skill.includes(agentPolicy), 'Include agentPolicy in the exported CLI skill');
const inline = text => text.split('`').filter((_, i) => i % 2);
const documented = new Set();
for (const code of inline(skill)) {
  if (!code.startsWith('teamwork ')) continue;
  const command = code.slice('teamwork '.length);
  if (local.has(command)) continue;
  const key = Object.keys(cli).find(key => command === key || command.startsWith(`${key} `));
  assert(key, `Unknown command in exported CLI skill: ${code}`);
  documented.add(key);
  for (const flag of options(code)) {
    assert(flag === 'json' || options(cli[key]).includes(flag),
      `${key}: unsupported option --${flag} in exported CLI skill`);
  }
}
compare('commands in exported CLI skill', sorted(documented), exposed('cli'));
const taskSkill = inline(readFileSync(new URL('skills/TEAMWORK.md', root), 'utf8'));
const examples = taskSkill.filter(code => code.startsWith('{')).map(code => JSON.parse(code));
compare('skills/TEAMWORK.md guide examples', sorted(examples.filter(e => e.action === 'guide').map(e => e.guide)), sorted(task.guide.enum));
for (const action of taskActions) {
  assert(taskSkill.includes(action) || examples.some(e => e.action === action), `Document ${action} in skills/TEAMWORK.md`);
}
console.log(`Agent contract OK: ${nativeActions.length} native actions, ${taskActions.length} task actions, ${dispatched.length} CLI commands.`);
