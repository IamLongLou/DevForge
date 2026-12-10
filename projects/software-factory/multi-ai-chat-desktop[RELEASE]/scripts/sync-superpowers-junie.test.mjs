import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const scriptPath = join(dirname(fileURLToPath(import.meta.url)), 'sync-superpowers-junie.mjs');

test('syncs only locked Superpowers skill trees and preserves unrelated Junie skills', async () => {
  const repoRoot = await mkdtemp(join(dirname(fileURLToPath(import.meta.url)), '.sync-superpowers-'));

  try {
    const sourceSkill = join(repoRoot, '.agents', 'skills', 'brainstorming');
    const nestedReference = join(sourceSkill, 'references', 'interview.md');
    const staleJunieFile = join(repoRoot, '.junie', 'skills', 'brainstorming', 'obsolete.md');
    const unrelatedSkill = join(repoRoot, '.junie', 'skills', 'local-helper', 'SKILL.md');

    await mkdir(dirname(nestedReference), { recursive: true });
    await mkdir(dirname(staleJunieFile), { recursive: true });
    await mkdir(dirname(unrelatedSkill), { recursive: true });
    await writeFile(join(sourceSkill, 'SKILL.md'), '---\nname: brainstorming\ndescription: Help brainstorm\n---\n');
    await writeFile(nestedReference, 'Ask one focused question.\n');
    await writeFile(staleJunieFile, 'This file is no longer in the shared source.\n');
    await writeFile(unrelatedSkill, 'Keep this project-specific skill.\n');
    await writeFile(join(repoRoot, 'skills-lock.json'), JSON.stringify({
      version: 2,
      skills: {
        brainstorming: { source: 'obra/superpowers', skillPath: 'skills/brainstorming/SKILL.md' },
        'local-helper': { source: 'example/team-skills', skillPath: 'skills/local-helper/SKILL.md' },
      },
    }));

    const result = spawnSync(process.execPath, [scriptPath, '--root', repoRoot], { encoding: 'utf8' });

    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.equal(
      await readFile(join(repoRoot, '.junie', 'skills', 'brainstorming', 'SKILL.md'), 'utf8'),
      '---\nname: brainstorming\ndescription: Help brainstorm\n---\n',
    );
    assert.equal(
      await readFile(join(repoRoot, '.junie', 'skills', 'brainstorming', 'references', 'interview.md'), 'utf8'),
      'Ask one focused question.\n',
    );
    await assert.rejects(readFile(staleJunieFile), { code: 'ENOENT' });
    assert.equal(await readFile(unrelatedSkill, 'utf8'), 'Keep this project-specific skill.\n');
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});