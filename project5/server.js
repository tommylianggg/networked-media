const express = require('express')
const nedb = require('@seald-io/nedb')
const nunjucks = require('nunjucks')
const cookieParser = require('cookie-parser')
const crypto = require('crypto')

const app = express()

const templeDb = new nedb({
    filename: 'temple.db',
    autoload: true,
})

const userDb = new nedb({
    filename: 'user.db', 
    autoload: true,
})

const LIFE = 100 * 24 * 60 * 60 * 1000
// const LIFE = 5 * 60 * 1000
let birthTime = 0
templeDb.findOne({ type: 'birth' }, (err, found) => {
    if (found) {
        birthTime = found.time
        console.log('temple born at', new Date(birthTime))
    } else {
        let birth = {
            type: 'birth', 
            time: Date.now()
        }
        templeDb.insert(birth, (err, newDoc) => {
            birthTime = newDoc.time
            console.log('temple built', new Date(birthTime))
        })
    }
})

function getRemaining() {
    let deathTime = birthTime + LIFE
    let remaining = deathTime - Date.now()
    if (remaining < 0) {
        remaining = 0
    }
    return remaining
}

const MACHINES = [
    { id: 'hermes', num: 'I', domain: 'network', col: 0, off: 0.72 },
    { id: 'apollo', num: 'II', domain: 'light', col: 1, off: 0.30 },
    { id: 'chronos', num: 'III', domain: 'time', col: 2, off: 0.58 },
    { id: 'zeus', num: 'IV', domain: 'power', col: 3, off: 0 },
    { id: 'mnemosyne', num: 'V', domain: 'memory', col: 4, off: 0.44 },
    { id: 'athena', num: 'VI', domain: 'language', col: 5, off: 0.16 },
    { id: 'poseidon', num: 'VII', domain: 'motion', col: 6, off: 0.86 },
]

const BLESSING = LIFE / 50
let prayers = []
userDb.find({}, (err, found) => {
    prayers = found
    console.log(prayers.length + ' prayers remembered')
})

function getBonus(id) {
    let bonus = 0
    let now = Date.now()
    for (let i = 0; i < prayers.length; i++) {
        let p = prayers[i]
        let age = now - p.time
        if (p.machine == id && age < BLESSING) {
            bonus = bonus + 0.1 * (1 - age / BLESSING)
        }
    }
    return bonus
}

function getMachines() {
    let timeLeft = getRemaining() / LIFE
    let list = []
    for (let i=0; i < MACHINES.length; i++) {
        let m = MACHINES[i]
        let health = (timeLeft - m.off) / (1 - m.off)
        if (health < 0) {
            health = 0
        }
        health = health + getBonus(m.id)
        if (health > 1) {
            health = 1
        }

        list.push({
            id: m.id,
            num: m.num,
            domain: m.domain,
            col: m.col,
            health: health,
            online: health > 0,
        })
    }
    return list
}

function serverIsDown(id) {
    let list = getMachines()
    for (let i = 0; i < list.length; i++) {
        if (list[i].id == id && !list[i].online) {
            return true
        }
    }
    return false
}

nunjucks.configure('view', {
    autoescape: true,
    express: app,
    noCache: true
})

const ORACLE = {
    hermes: "Your message was carried, traveler, but the road it took has crumbled, so listen for the answer in the wrong direction.",
    apollo: "I see your tomorrow clearly, and it shines brighter than the light that once filled this hall.",
    chronos: "You prayed a moment ago, and I have already eaten it, as I will eat this temple, and you.",
    zeus: "The thunder heard you, mortal, though the sky I once ruled no longer remembers my name.",
    mnemosyne: "I will remember your prayer long after the stone forgets the hands that carved it.",
    athena: "Wisdom is not given but rebuilt, stone by stone, from what others let fall.",
    poseidon: "The sea that swallows the shore will also return what it took, though never in the same shape.",
}

function getUid(req, res) {
    let uid = req.cookies.uid
    if (!uid) {
        uid = crypto.randomUUID()
    }
    res.cookie('uid', uid, { maxAge: 400 * 24 * 60 * 60 * 1000, httpOnly: true })
    return uid
}
function checkPrayed(uid, callback) {
    if (serverIsDown('mnemosyne')) {
        callback(false)
        return
    }
    userDb.findOne({ uid: uid, action: 'pray' }, (err, found) => {
        callback(found != null)
    })
}

function getLog(callback) {
    let entries = []
    entries.push({
        time: birthTime,
        type: 'birth',
        text: 'temple.delphi came online · 7 machines running'
    })
    for (let i = 0; i < MACHINES.length; i++) {
        let m = MACHINES[i]
        let shutdownTime = birthTime + LIFE * (1 - m.off)
        if (shutdownTime <= Date.now()) {
            entries.push({
                time: shutdownTime,
                type: 'shutdown',
                text: m.id + ' shut down · ' + m.domain + ' lost'
            })
        }
    }
    userDb.find({ action: 'pray' }, (err, prayers) => {
        for (let i = 0; i < prayers.length; i++) {
            let p = prayers[i]
            entries.push({
                time: p.time,
                type: 'prayer',
                text: 'visitor ' + p.uid.slice(0, 4) + ' prayed to ' + p.machine
            })
        }
        entries.sort((a, b) => b.time - a.time)
        callback(entries)
    })
}

function formatTime(time) {
    if (serverIsDown('chronos')) {
        return '??/??/????, ??:??:??'
    }
    return new Date(time).toLocaleString('en-US')
}

app.use(express.static('public'))
app.use(express.urlencoded({extended: true}))
app.set('view engine', 'njk')
app.use(cookieParser())

app.get('/', (req, res) => {
    res.render('temple.njk')
})
app.get('/temple', (req, res) => {
    res.render('temple.njk', { remaining: getRemaining() })
})

app.get('/log', (req, res) => {
    getLog((entries) => {
        if (serverIsDown('mnemosyne')) {
            entries = entries.slice(0, 5)
        }
        for (let i = 0; i < entries.length; i++) {
            entries[i].when = formatTime(entries[i].time)
        }
        res.render('log.njk', { entries: entries })
    })
})

app.get('/pray', (req, res) => {
    let uid = getUid(req, res)
    checkPrayed(uid, (prayed) => {
        res.render('pray.njk', {
            machines: MACHINES,
            prayed: prayed
        })
    })
})

app.post('/pray', (req, res) => {
    let uid = getUid(req, res)
    let machine = req.body.machine
    checkPrayed(uid, (prayed) => {
        if (prayed) {
            res.redirect('/pray')
            return
        }
        let prayer = {
            uid: uid,
            action: 'pray',
            machine: machine,
            time: Date.now()
        }
        userDb.insert(prayer, (err, newDoc) => {
            prayers.push(newDoc)
            res.redirect('/oracle/' + machine)
        })
    })
})
app.get('/oracle/:machine', (req, res) => {
    let id = req.params.machine
    res.render('oracle.njk', {
        id: id,
        words: ORACLE[id]
    })
})

app.get('/dust', (req, res) => {
    res.render('dust.njk')
})

app.get('/status', (req, res) => {
    res.json({
        remaining: getRemaining(),
        life: LIFE,
        machines: getMachines()
    })
})

app.listen(6007, () => {
    console.log('http://localhost:6007')
})