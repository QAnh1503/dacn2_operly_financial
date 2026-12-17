// Run from backend. A fresh directory keeps the user's dist and generated client intact.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const dir = fs.mkdtempSync('node_modules/.cache/roms-phase1-build-');
console.log(dir);
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  /^(path|systemroot|temp|tmp|localappdata|appdata|userprofile|comspec|pathext|windir|homedrive|homepath)$/i.test(key)));
Object.assign(env, { CHECKPOINT_DISABLE: '1', PRISMA_HIDE_UPDATE_MESSAGE: '1' });
for (const file of ['src', 'package.json', 'nest-cli.json', 'tsconfig.json', 'tsconfig.build.json', 'prisma/schema.prisma']) {
  fs.cpSync(file, path.join(dir, file), { recursive: true, errorOnExist: true, force: false });
}
const run = (...args) => {
  const result = spawnSync(process.execPath, args, { cwd: dir, env, stdio: 'inherit' });
  console.log(args.join(' '), result.status, result.error?.code ?? '');
  if (result.status !== 0) process.exit(1);
};
const hashes = root => fs.readdirSync(root, {recursive:true}).sort().filter(file =>
  fs.statSync(path.join(root,file)).isFile()).map(file => [file, createHash('sha256')
    .update(fs.readFileSync(path.join(root,file))).digest('hex')]);
const prisma = '../../prisma/build/index.js';
run(prisma, 'validate', '--schema', 'prisma/schema.prisma');
run(prisma, 'generate', '--schema', 'prisma/schema.prisma');
const generated = hashes(path.join(dir, 'src/generated/prisma'));
console.log('generated files', generated.length, 'byte match', JSON.stringify(generated) === JSON.stringify(hashes('src/generated/prisma')));
if (JSON.stringify(hashes('src')) !== JSON.stringify(hashes(path.join(dir, 'src')))) {
  // Build precisely the checked source even if Prisma embeds a different generator path.
  for (const [file] of generated) {
    fs.copyFileSync(path.join('src/generated/prisma', file), path.join(dir, 'src/generated/prisma', file));
  }
}
if (JSON.stringify(hashes('src')) !== JSON.stringify(hashes(path.join(dir,'src')))) throw Error('Source mismatch');
run('../../@nestjs/cli/bin/nest.js', 'build');
console.log('compiled files', hashes(path.join(dir,'dist')).length);
