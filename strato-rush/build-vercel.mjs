import {readFileSync, writeFileSync} from 'node:fs'
const path = 'dist/client/pilot.js'
const script = readFileSync(path,'utf8')
writeFileSync(path, script
  .replace('/signin-with-chatgpt?', 'https://strato-rush.blossomingquince512.chatgpt.site/signin-with-chatgpt?')
  .replace('Sign in with ChatGPT', 'Play on ChatGPT with your account'))
