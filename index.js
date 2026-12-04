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
        uptime: Math.floor(process.uptime())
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
        browser: ['BGT OMNIX MD', 'Chrome', '1.0.0'],
    });
    
    sock.ev.on('creds.update', saveCreds);
    await new Promise(r => setTimeout(r, 2000));
    
    // THIS INJECTS YOUR CUSTOM CODE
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
        browser: ['BGT OMNIX MD', 'Chrome', '1.0.0'],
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
                    console.log(`\n  🔑 PAIRING CODE: ${code}\n`);
                } catch (e) {}
            }
        }

        if (connection === 'open') {
            config.botNumber = sock.user.id.split(':')[0];
            console.log('\n✅ BGT OMNIX MD is ONLINE!');
            await sock.sendMessage(`${config.ownerNumber[0]}@s.whatsapp.net`, {
                text: `✅ *BGT OMNIX MD Connected!*\n\nType /menu to begin.`
            });
        }

        if (connection === 'close') {
            const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
            if (code !== DisconnectReason.loggedOut) {
                setTimeout(startBot, 3000);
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
}

startBot().catch(console.error);
