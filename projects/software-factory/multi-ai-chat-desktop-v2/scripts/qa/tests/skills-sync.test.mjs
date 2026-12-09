import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncSuperpowersSkills } from '../../sync-superpowers-junie.mjs';

const roots = [];
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

async function createProjectRoot() {
  const root = await mkdtemp(join(tmpdir(), 'multi-ai-chat-skills-'));
  roots.push(root);
  await writeFile(join(root, 'skills-lock.json'), JSON.stringify({
    skills: {
      'locked-skill': {
        source: 'obra/superpowers',
        skillPath: 'skills/locked-skill/SKILL.md',
      },
    },
  }));

  const lockedSkill = join(root, '.agents', 'skills', 'locked-skill');
  await mkdir(join(lockedSkill, 'references'), { recursive: true });
  await writeFile(join(lockedSkill, 'SKILL.md'), '---\nname: locked-skill\ndescription: test\n---\n');
  await writeFile(join(lockedSkill, 'references', 'guide.md'), 'locked reference');

  const sharedSkills = join(root, '.agents', 'skills');
  for (const name of ['tauri-plugin-integration', 'rust-quality']) {
    const skill = join(sharedSkills, name);
    await mkdir(skill, { recursive: true });
    await writeFile(join(skill, 'SKILL.md'), `---\nname: ${name}\ndescription: test ${name}\n---\n`);
    await writeFile(join(skill, 'reference.md'), `${name} reference`);
  }

  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

test('syncs curated skills and locked Superpowers while preserving unrelated Junie skills', async () => {
  const root = await createProjectRoot();
  const junieSkills = join(root, '.junie', 'skills');
  const unrelated = join(junieSkills, 'unrelated-skill');
  const staleTauriFile = join(junieSkills, 'tauri-plugin-integration', 'stale.md');
  await mkdir(unrelated, { recursive: true });
  await writeFile(join(unrelated, 'SKILL.md'), 'keep this skill');
  await mkdir(join(junieSkills, 'locked-skill'), { recursive: true });
  await writeFile(join(junieSkills, 'locked-skill', 'stale.md'), 'replace locked skill');
  await mkdir(join(junieSkills, 'tauri-plugin-integration'), { recursive: true });
  await writeFile(staleTauriFile, 'remove stale file in owned destination');

  const synced = await syncSuperpowersSkills({ repoRoot: root });

  assert.deepEqual(synced, ['locked-skill', 'tauri-plugin-integration', 'rust-quality']);
  assert.equal(await readFile(join(junieSkills, 'locked-skill', 'references', 'guide.md'), 'utf8'), 'locked reference');
  assert.equal(await readFile(join(junieSkills, 'tauri-plugin-integration', 'reference.md'), 'utf8'), 'tauri-plugin-integration reference');
  assert.equal(await readFile(join(junieSkills, 'rust-quality', 'reference.md'), 'utf8'), 'rust-quality reference');
  assert.equal(await readFile(join(unrelated, 'SKILL.md'), 'utf8'), 'keep this skill');
  await assert.rejects(readFile(staleTauriFile));
});

test('fails clearly when a curated skill entrypoint is missing', async () => {
  const root = await createProjectRoot();
  await rm(join(root, '.agents', 'skills', 'rust-quality'), { recursive: true });

  await assert.rejects(
    syncSuperpowersSkills({ repoRoot: root }),
    /Missing skill entry point: .*rust-quality.*SKILL\.md/,
  );
});

test('rejects a curated skill whose frontmatter name differs from its folder', async () => {
  const root = await createProjectRoot();
  await writeFile(
    join(root, '.agents', 'skills', 'rust-quality', 'SKILL.md'),
    '---\nname: wrong-name\ndescription: test\n---\n',
  );

  await assert.rejects(
    syncSuperpowersSkills({ repoRoot: root }),
    /Skill name mismatch for rust-quality/,
  );
});

test('rejects a curated skill without a description', async () => {
  const root = await createProjectRoot();
  await writeFile(
    join(root, '.agents', 'skills', 'rust-quality', 'SKILL.md'),
    '---\nname: rust-quality\n---\n',
  );

  await assert.rejects(
    syncSuperpowersSkills({ repoRoot: root }),
    /Missing skill description: .*rust-quality.*SKILL\.md/,
  );
});

test('rejects an empty description followed by other metadata', async () => {
  const root = await createProjectRoot();
  await writeFile(
    join(root, '.agents', 'skills', 'rust-quality', 'SKILL.md'),
    '---\nname: rust-quality\ndescription:\nlicense: MIT\n---\n',
  );

  await assert.rejects(
    syncSuperpowersSkills({ repoRoot: root }),
    /Missing skill description: .*rust-quality.*SKILL\.md/,
  );
});

test('keeps real Junie mirrors identical and reviewed E2E skills absent', async () => {
  for (const name of ['tauri-plugin-integration', 'rust-quality']) {
    const source = await readFile(join(projectRoot, '.agents', 'skills', name, 'SKILL.md'));
    const mirror = await readFile(join(projectRoot, '.junie', 'skills', name, 'SKILL.md'));
    assert.deepEqual(mirror, source, `${name} Junie mirror must match its canonical source`);
  }

  for (const name of ['e2e-debugger', 'e2e-reviewer', 'playwright-test-generator']) {
    assert.equal(existsSync(join(projectRoot, '.agents', 'skills', name)), false);
    assert.equal(existsSync(join(projectRoot, '.junie', 'skills', name)), false);
  }
});