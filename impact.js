import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function analyze(services, changedPaths) {
  if (!services || typeof services !== 'object' || Array.isArray(services) || !Array.isArray(changedPaths)) throw new Error('Invalid input');
  const reverse = new Map(), edges = new Map();
  for (const [name, service] of Object.entries(services)) {
    if (!service || !Array.isArray(service.dependsOn) || !Array.isArray(service.paths) ||
        !service.paths.every(p => typeof p === 'string' && p.length > 0)) throw new Error(`Invalid service ${name}`);
    edges.set(name, [...new Set(service.dependsOn)].sort()); reverse.set(name, []);
  }
  for (const [name, dependencies] of edges) {
    for (const dependency of dependencies) {
      if (!edges.has(dependency)) throw new Error(`Unknown dependency ${dependency} in ${name}`);
      reverse.get(dependency).push(name);
    }
  }
  const visiting = new Set(), visited = new Set(), order = [];
  function visit(name, path) {
    if (visiting.has(name)) throw new Error(`Dependency cycle: ${[...path, name].join(' -> ')}`);
    if (visited.has(name)) return;
    visiting.add(name);
    for (const dependency of edges.get(name)) visit(dependency, [...path, name]);
    visiting.delete(name); visited.add(name); order.push(name);
  }
  for (const name of [...edges.keys()].sort()) visit(name, []);
  const direct = new Set(), unowned = [];
  for (const path of changedPaths) {
    if (typeof path !== 'string' || path.startsWith('/') || path.includes('\\') || path.split('/').some(p => p === '..' || p === '.')) throw new Error('Use normalized repository-relative paths');
    let owned = false;
    for (const [name, service] of Object.entries(services)) {
      if (service.paths.some(prefix => path === prefix.replace(/\/$/, '') || path.startsWith(prefix.endsWith('/') ? prefix : prefix + '/'))) {
        direct.add(name); owned = true;
      }
    }
    if (!owned) unowned.push(path);
  }
  const reasons = new Map([...direct].sort().map(name => [name, [name]]));
  const queue = [...reasons.keys()];
  for (let i = 0; i < queue.length; i++) {
    for (const dependent of reverse.get(queue[i]).sort()) {
      if (!reasons.has(dependent)) { reasons.set(dependent, [...reasons.get(queue[i]), dependent]); queue.push(dependent); }
    }
  }
  return { direct: [...direct].sort(), affected: order.filter(name => reasons.has(name)),
    reasons: Object.fromEntries([...reasons.entries()].sort(([a],[b]) => a.localeCompare(b))), unowned: unowned.sort() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const file = process.argv[2];
    if (!file || process.argv.length < 4) throw new Error('Usage: node impact.js manifest.json changed/path [...]');
    console.log(JSON.stringify(analyze(JSON.parse(readFileSync(file, 'utf8')), process.argv.slice(3)), null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
