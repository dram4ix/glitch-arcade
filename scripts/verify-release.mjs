import {setTimeout as delay} from 'node:timers/promises'

const revision = process.env.GITHUB_SHA
const target = new URL(process.env.SMOKE_URL)
if (target.protocol !== 'https:' || !/^[a-f0-9]{40}$/.test(revision ?? '')) {
  throw new Error('Public verification requires an HTTPS URL and a full Git commit SHA')
}

const manifest = new URL('revision.json', target.href.endsWith('/') ? target : target.href + '/')
manifest.searchParams.set('sha', revision)

for (let attempt = 0; attempt < 18; attempt++) {
  try {
    const response = await fetch(manifest, {cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(6000)})
    if (response.ok && (await response.json()).sha === revision) {
      console.log('Verified public build: ' + revision)
      process.exit(0)
    }
  } catch (error) {
    console.warn('Revision check: ' + error.message)
  }
  if (attempt < 17) await delay(5000)
}

throw new Error('The deployment did not serve revision ' + revision)
