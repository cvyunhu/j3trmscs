import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
const __dirname = path.dirname(fileURLToPath(import.meta.url))

const eventsPath = path.join(__dirname, '..', 'data', 'events.json')
const generatedPath = path.join(__dirname, '..', 'data', 'daily-branches-generated.json')

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
const { options: branchOptions, events: branchEvents } = JSON.parse(fs.readFileSync(generatedPath, 'utf8'))

const dailyChoice = events.find(e => e.id === 'event_day_minus3_choice')
if (!dailyChoice) throw new Error('event_day_minus3_choice not found')
dailyChoice.options.push(...branchOptions)
events.push(...branchEvents)

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Merged', branchOptions.length, 'options into event_day_minus3_choice and', branchEvents.length, 'events into events.json')
