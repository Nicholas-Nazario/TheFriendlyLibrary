const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const YAML = require('yaml')

function loadRoster() {
  let config
  try {
    config = YAML.parse(readFileSync(join(__dirname, 'members.yaml'), 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Run npm run setup and add your Hardcover usernames to members.yaml')
    throw error
  }
  if (!Array.isArray(config?.members) || !config.members.length) throw Error('members.yaml must contain a non-empty members list')
  const roster = config.members.map(member => member?.username)
  if (roster.some(name => typeof name !== 'string' || !name.trim() || name !== name.trim() || name.startsWith('@')))
    throw Error('Each member must have a Hardcover username without @ or surrounding whitespace')
  if (new Set(roster.map(name => name.toLowerCase())).size !== roster.length) throw Error('Duplicate member username in members.yaml')
  return roster
}
const roster = loadRoster()
async function graphql(query, token) {
  const response = await fetch('https://api.hardcover.app/v1/graphql', {
    method:'POST', headers:{authorization:'Bearer '+token.replace(/^Bearer /i,''),
      'content-type':'application/json','user-agent':'FriendlyLibrary/1.0'},
    body:JSON.stringify({query}), signal:AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('Hardcover HTTP '+response.status)
  const result = await response.json()
  if (result.errors) throw Error(result.errors[0].message)
  return result.data
}
async function members() {
  const {users} = await graphql('{users(where:{username:{_in:'+JSON.stringify(roster)+'}}){id username}}',
    process.env.HARDCOVER_API_TOKEN)
  const missing = roster.filter(name => !users.some(user => user.username === name))
  if (missing.length) throw Error('Check these Hardcover usernames in members.yaml: '+missing.join(', '))
  return {names:Object.fromEntries(users.map(user=>[user.id,user.username]))}
}
module.exports = {members,graphql}
