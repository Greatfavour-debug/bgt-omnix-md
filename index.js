require('dotenv').config();
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = require('ceaser-baileys');
const pino = require('pino');
const { Boom } = require('@hapi/boom');
const fs = require('fs-extra');
const path = require('path');
const config = require('./config');
const { handleCommand } = require('./lib/commands');
const express = require('express');

const app = express();
app.use(express.static(path.join(__dirname, 'web')));
app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'web', 'index.html'));
});

app.get('/status', (req, res) => {
    res.json({ 
        status: 'online', 
        botName: config.botNameShort, 
        version: config.version,
        uptime: Math.floor(process.uptime()),
        commands: '500+'
    });
});

app.post('/pair', async (req, res) => {
    const { number } = req.body;
    if (!number) return res.json({ success: false, error: 'No number provided' });
    try {
        const code = await generatePairingCode(number.replace(/[^0-9]/g, ''));
        res.json({ success: true, code });
    } catch (e) {
        res.json({ success: false, error: e.message });
    }
});

app.listen(config.webPort, () => {
    console.log(`🌐 Web panel live on port ${config.webPort}`);
});

let pairingSock = null;

async function generatePairingCode(number) {
    const { state, saveCreds } = await useMultiFileAuthState('./sessions/web_' + number);
    const { version } = await fetchLatestBaileysVersion();
    
    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
        },
        browser: ['ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ', 'Chrome', '1.0.0'],
    });
    
    sock.ev.on('creds.update', saveCreds);
    await new Promise(r => setTimeout(r, 2000));
    
    const code = await sock.requestPairingCode(number, 'BGTOMNIX');
    return code;
}

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./sessions/main');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
        },
        browser: ['ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ', 'Chrome', '1.0.0'],
        getMessage: async () => ({ conversation: 'hello' }),
        defaultQueryTimeoutMs: 60000,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === 'connecting') {
            if (!sock.authState.creds.registered) {
                await new Promise(r => setTimeout(r, 3000));
                try {
                    const ownerNum = config.ownerNumber[0];
                    const code = await sock.requestPairingCode(ownerNum, 'BGTOMNIX');
                    console.log('\n╔══════════════════════════════════╗');
                    console.log('║   ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ PAIRING CODE   ║');
                    console.log('╚══════════════════════════════════╝');
                    console.log(`\n  🔑 CODE: ${code}\n`);
                    console.log('WhatsApp → ⋮ → Linked Devices → Link a Device → Link with phone number\n');
                } catch (e) {
                    console.log('Pairing error:', e.message);
                }
            }
        }

        if (connection === 'open') {
            config.botNumber = sock.user.id.split(':')[0];
            console.log('\n✅ ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ is ONLINE!');
            console.log(`📱 Bot Number: ${config.botNumber}`);
            await sock.sendMessage(`${config.ownerNumber[0]}@s.whatsapp.net`, {
                text: `╔══════════════════════╗\n║ ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ ONLINE ║\n╚══════════════════════╝\n\n✅ Connected!\n⚡ Version: ${config.version}\n🌍 Mode: ${config.mode.toUpperCase()}\n\nType /menu to begin`
            });
        }

        if (connection === 'close') {
            const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
            if (code !== DisconnectReason.loggedOut) {
                console.log('Reconnecting...');
                setTimeout(startBot, 3000);
            } else {
                console.log('Logged out.');
            }
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message) continue;
            await handleCommand(sock, msg, config);
        }
    });

    const deletedMessages = {};
    sock.ev.on('messages.upsert', ({ messages }) => {
        messages.forEach(m => {
            if (m.message) deletedMessages[m.key.id] = { msg: m, time: Date.now() };
        });
    });

    sock.ev.on('messages.delete', async ({ keys }) => {
        if (!config.antiDelete) return;
        for (const key of keys) {
            const deleted = deletedMessages[key.id];
            if (deleted && !deleted.msg.key.fromMe) {
                const from = deleted.msg.key.remoteJid;
                const sender = deleted.msg.key.participant || from;
                const content = deleted.msg.message?.conversation || deleted.msg.message?.extendedTextMessage?.text || '[media]';
                await sock.sendMessage(from, {
                    text: `🗑️ *ANTI-DELETE*\n\n👤 @${sender.replace('@s.whatsapp.net', '')}\n💬 "${content}"`,
                    mentions: [sender]
                });
            }
        }
    });

    sock.ev.on('call', async (calls) => {
        if (!config.antiCall) return;
        for (const call of calls) {
            if (call.status === 'offer') {
                await sock.rejectCall(call.id, call.from);
                await sock.sendMessage(call.from, { text: '❌ Calls disabled by owner.' });
            }
        }
    });

    return sock;
}

startBot().catch(console.error);
