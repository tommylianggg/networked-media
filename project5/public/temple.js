const TEMPLE = [
	"                            .",
	"                       _.-'   '-._",
	"                  _.-'             '-._",
	"             _.-'          (@)          '-._",
	"        _.-'    ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~    '-._",
	"   _.-'                                           '-._",
	"  [===================================================]",
	"   |  ||| () ||| () ||| () ||| () ||| () ||| () |||  |",
	"   |_________________________________________________|",
	"     [===]  [===]  [===]  [===]  [===]  [===]  [===]",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"      |:|    |:|    |:|    |:|    |:|    |:|    |:|",
	"     _|:|_  _|:|_  _|:|_  _|:|_  _|:|_  _|:|_  _|:|_",
	"   |=================================================|",
	"  |___________________________________________________|",
	" |_____________________________________________________|",
	"|_______________________________________________________|",
	"",
	"       I     II     III    IV      V     VI     VII"
]

const COLUMNS = [7, 14, 21, 28, 35, 42, 49]
function whichColumn(col) {
    for (let i = 0; i < COLUMNS.length; i++) {
        if (col >= COLUMNS[i] - 2 && col <= COLUMNS[i] + 2) {
            return i
        }
    }
    return -1
}
function isColumnDown(c) {
    for (let i = 0; i < machines.length; i++) {
        if (machines[i].col == c && !machines[i].online) {
            return true
        }
    }
    return false
}

const GLITCH = '?!¿¦¬░▒▓█.:%#~^*"$Ø§¤@'
function drawTemple() {
    let decay = getDecay()
    let still = isDown('poseidon')

    let glitchRow = -1
    if (!still && Math.random() < 0.1 + decay * 0.5) {
        glitchRow = Math.floor(Math.random() * TEMPLE.length)
    }
    let jump = 1 + Math.floor(Math.random() * 6)
    let goRight = Math.random() < 0.5

    let lines = []
    for (let row = 0; row < TEMPLE.length; row++) {
        let line = TEMPLE[row]
        let newLine = ''
        for (let col = 0; col < line.length; col++) {
            let char = line[col]
            let r = fixedRandom(row, col)
            let c = whichColumn(col)
            if (c != -1 && row >= 9 && row <= 17 && isColumnDown(c)) {
                if (row >= 16 && r < 0.4) {
                    newLine = newLine + '.'
                } else {
                    newLine = newLine + ' '
                }
            } else if (char == ' '){
                newLine = newLine + ' '
            } else if (r < decay * 0.6) {
                newLine = newLine + ' '
            }  else if (r < decay) {
                let g = Math.floor(Math.random() * GLITCH.length)
                if (still) {
                    g = Math.floor(r * 1000) % GLITCH.length
                }
                newLine = newLine + GLITCH[g]
            } else {
                newLine = newLine + char
            }
        }

        if (row == glitchRow) {
            if (goRight) {
                newLine = ' '.repeat(jump) + newLine
            } else {
                newLine = newLine.slice(jump)
            }
            let color = 'glitch-red'
            if (Math.random() < 0.5) {
                color = 'glitch-cyan'
            }
            newLine = '<span class="' + color + '">' + newLine + '</span>'
        }

        lines.push(newLine)
    }
    document.getElementById('temple').innerHTML = lines.join('\n')

    let offset = decay * 3
    document.getElementById('temple').style.textShadow = (-offset) + 'px 0 rgba(255, 46, 77, 0.75), ' + offset + 'px 0 rgba(46, 230, 214, 0.65)'
}

let machines = []
let remaining = 0
let life = 1

window.onload = () => {
    getStatus()
    setInterval(tick, 1000)
    setInterval(getStatus, 60 * 1000)

    setInterval(drawTemple, 100)

    let links = document.querySelectorAll('.net')
    for (let i = 0; i < links.length; i++) {
        links[i].addEventListener('click', (event) => {
            if (isDown('hermes')) {
                event.preventDefault()

                let message = 'ERR_CONNECTION_REFUSED · Hermes is offline'
                if (isDown('athena')) {
                    message = garble(message)
                }
                document.getElementById('error').textContent = message
            }
        })
    }
}
async function getStatus() {
    let response = await fetch('/status')
    let json = await response.json()
    remaining = json.remaining
    life = json.life
    machines = json.machines
    drawMachines()
    applyEffects()
    show()
}

function asciiBar(health) {
    let total = 20
    let filled = Math.round(health * total)
    let empty = total - filled
    return '[' + '#'.repeat(filled) + '-'.repeat(empty) + ']'
}

function drawMachines() {
    let html = ''
    for (let i = 0; i < machines.length; i++) {
        let m = machines[i]
        let percent = Math.round(m.health * 100)
        let state = 'online'
        if (!m.online) {
            state = 'offline'
        }

        let name = m.id
        let domain = m.domain
        if (isDown('athena')) {
            name = garble(name)
            domain = garble(domain)
        }

        html = html + '<li class="' + state + '">'
        html = html + '<span>' + m.num + '</span>'
        html = html + '<span>' + name + '</span>'
        html = html + '<span>' + domain + '</span>'
        html = html + '<span>' + asciiBar(m.health) + '</span>'
        html = html + '<span>' + percent + '%</span>'
        html = html + '</li>'
    }
    document.getElementById('machines').innerHTML = html
}

function isDown(id) {
    for (let i = 0; i < machines.length; i++) {
        if (machines[i].id == id && !machines[i].online) {
            return true
        }
    }
    return false
}

function applyEffects() {
    if (isDown('apollo')) {
        document.querySelector('main').style.filter = 'brightness(0.35)'
    } else {
        document.querySelector('main').style.filter = 'none'
    }

    if (isDown('athena')) {
        document.getElementById('hud').textContent = garble('Temple - 7 Gods')
    }

    if (isDown('zeus')) {
        window.location = '/dust'
    }
}

function garble(text) {
    let result = ''
    for (let i = 0; i < text.length; i++) {
        if (text[i] != ' ' && Math.random() < 0.5) {
            let g = Math.floor(Math.random() * GLITCH.length)
            result = result + GLITCH[g]
        } else {
            result = result + text[i]
        }
    }
    return result
}

function tick() {
    remaining = remaining - 1000
    if (remaining < 0) {
        remaining = 0
    }
    show()
}
function twoDigits(number) {
    if (number < 10) {
        return '0' + number
    } else {
        return '' + number
    }
}
function show() {
    let totalSeconds = Math.floor(remaining / 1000)
    let days = Math.floor(totalSeconds / 86400)
    let hours = Math.floor((totalSeconds % 86400) / 3600)
    let minutes = Math.floor((totalSeconds % 3600) / 60)
    let seconds = totalSeconds % 60

    let text = twoDigits(days) + ':' + twoDigits(hours) + ':' + twoDigits(minutes) + ':' + twoDigits(seconds)

    if (isDown('chronos')) {
        text = twoDigits(days) + ':??:??:??'
    }

    document.getElementById('countdown').textContent = text
}

function getDecay() {
    return 1 - remaining / life
    // return 0.5
}
function fixedRandom(row, col) {
  const x = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
  return x - Math.floor(x);
}