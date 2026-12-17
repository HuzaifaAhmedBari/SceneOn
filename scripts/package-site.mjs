import {cpSync,mkdirSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
cpSync('worker/index.js','dist/server/index.js')
cpSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('drizzle','dist/drizzle',{recursive:true})
