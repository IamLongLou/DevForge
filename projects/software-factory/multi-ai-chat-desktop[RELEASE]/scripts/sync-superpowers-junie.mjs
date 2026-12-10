import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const localSkills = ['tauri-plugin-integration', 'rust-quality'];

async function validateLocalSkill({ root, name }) {
  const source = join(root, '.agents', 'skills', name);
  const entryFile = join(source, 'SKILL.md');
  let content;

  try {
    content = await readFile(entryFile, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Missing skill entry point: ${entryFile}`, { cause: error });
    }
    throw error;
  }

  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1];
  if (!frontmatter) throw new Error(`Invalid skill frontmatter: ${entryFile}`);

  const declaredName = /^name:[ \t]*([^\s#]+)[ \t]*$/m.exec(frontmatter)?.[1];
  if (declaredName !== name) throw new Error(`Skill name mismatch for ${name}: ${entryFile}`);

  if (!/^description:[ \t]*\S/m.test(frontmatter)) {
    throw new Error(`Missing skill description: ${entryFile}`);
  }

  return source;
}

export async function syncSuperpowersSkills({ repoRoot }) {
  if (!repoRoot) throw new Error('repoRoot is required');

  const root = resolve(repoRoot);
  const lock = JSON.parse(await readFile(join(root, 'skills-lock.json'), 'utf8'));
  const entries = Object.entries(lock.skills ?? {}).filter(([, skill]) => skill.source === 'obra/superpowers');
  const localSources = await Promise.all(localSkills.map(async (name) => ({
    name,
    source: await validateLocalSkill({ root, name }),
  })));

  if (entries.length === 0) throw new Error('No obra/superpowers skills found in skills-lock.json');

  const destinationRoot = join(root, '.junie', 'skills');
  await mkdir(destinationRoot, { recursive: true });

  for (const [name, skill] of entries) {
    const match = /^skills\/([a-z0-9-]+)\/SKILL\.md$/.exec(skill.skillPath ?? '');
    if (!match || match[1] !== name) {
      throw new Error(`Invalid Superpowers skill path for ${name}: ${skill.skillPath}`);
    }

    const source = join(root, '.agents', 'skills', name);
    const entryFile = join(source, 'SKILL.md');
    if (!(await stat(entryFile)).isFile()) throw new Error(`Missing skill entry point: ${entryFile}`);

    const destination = join(destinationRoot, name);
    await rm(destination, { recursive: true, force: true });
    await cp(source, destination, { recursive: true, force: true });
  }

  for (const { name, source } of localSources) {
    const destination = join(destinationRoot, name);
    await rm(destination, { recursive: true, force: true });
    await cp(source, destination, { recursive: true, force: true });
  }

  return [...entries.map(([name]) => name), ...localSkills];
}

async function main() {
  const rootIndex = process.argv.indexOf('--root');
  const repoRoot = rootIndex === -1 ? process.cwd() : process.argv[rootIndex + 1];
  if (!repoRoot || repoRoot.startsWith('--')) throw new Error('Expected a directory after --root');

  const skills = await syncSuperpowersSkills({ repoRoot });
  console.log(`Synchronized ${skills.length} skills to .junie/skills.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}