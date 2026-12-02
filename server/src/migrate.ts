import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sql } from './db'

const dir = join(process.cwd(), 'server', 'migrations')

await sql`
  create table if not exists schema_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )
`

const existing = await sql<{ name: string }[]>`select name from schema_migrations`
const applied = new Set(existing.map((row) => row.name))

// Bootstrap a database created before the tracking table existed.
const hasProfiles = await sql<{ table: string | null }[]>`
  select to_regclass('public.profiles')::text as table
`
if (hasProfiles[0]?.table && !applied.has('0001_init.sql')) {
  await sql`insert into schema_migrations (name) values ('0001_init.sql') on conflict do nothing`
  applied.add('0001_init.sql')
}

const files = (await readdir(dir))
  .filter((file) => file.endsWith('.sql'))
  .sort()

for (const file of files) {
  if (applied.has(file)) {
    console.log(`[migrate] skip ${file}`)
    continue
  }
  const content = await readFile(join(dir, file), 'utf8')
  console.log(`[migrate] ${file}`)
  await sql.begin(async (tx) => {
    await tx.unsafe(content)
    await tx`insert into schema_migrations (name) values (${file})`
  })
}

console.log('[migrate] ok')
await sql.end()
