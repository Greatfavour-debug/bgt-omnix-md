require('dotenv').config();
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, jidDecode, getContentType, generateWAMessageFromContent, proto } = require('@whiskeysockets/baileys');
const pino = require('pino');
const { Boom } = require('@hapi/boom');
const fs = require('fs-extra');
const path = require('path');
const config = require('./config');
const { handleCommand } = require('./lib/commands');
const express = require('express');

// Keep alive web server
const app = express();
app.use(express.static(path.join(__dirname, 'web')));
app.use(express.json());

const activeSessions = {};

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'web', 'index.html'));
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

app.get('/status', (req, res) => {
    const sessions = Object.keys(activeSessions).length;
    res.json({ status: 'online', sessions, botName: config.botNameShort, version: config.version });
});

app.listen(config.webPort, () => {
    console.log(`🌐 Web panel running on port ${config.webPort}`);
});

// Global pairing socket for web
let pairingSocket = null;

async function generatePairingCode(number) {
    if (!pairingSocket || !pairingSocket.authState.creds.registered === false) {
        const { state, saveCreds } = await useMultiFileAuthState('./sessions/web_session');
        const { version } = await fetchLatestBaileysVersion();
        pairingSocket = makeWASocket({
            version,
            logger: pino({ level: 'silent' }),
            printQRInTerminal: false,
            auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) },
            browser: ['ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ', 'Chrome', '1.0.0'],
        });
        pairingSocket.ev.on('creds.update', saveCreds);
    }
    await new Promise(r => setTimeout(r, 2000));
    const code = await pairingSocket.requestPairingCode(number);
    return code;
}

// Main bot connection
async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./sessions/main');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) },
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
                    const code = await sock.requestPairingCode(ownerNum);
                    console.log('\n╔══════════════════════════════════╗');
                    console.log('║   ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ PAIRING CODE   ║');
                    console.log('╚══════════════════════════════════╝');
                    console.log(`\n  🔑 CODE: ${code}\n`);
                    console.log('WhatsApp → Settings → Linked Devices → Link a Device → Link with phone number\n');
                } catch (e) {
                    console.log('Pairing error:', e.message);
                }
            }
        }

        if (connection === 'open') {
            config.botNumber = sock.user.id.split(':')[0];
            console.log('\n✅ ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ is ONLINE!');
            console.log(`📱 Bot Number: ${config.botNumber}`);
            
            // Send startup message to owner
            await sock.sendMessage(`${config.ownerNumber[0]}@s.whatsapp.net`, {
                text: `╔══════════════════════╗\n║ ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ ONLINE ║\n╚══════════════════════╝\n\n✅ Bot is now connected!\n⚡ Version: ${config.version}\n🌍 Mode: ${config.mode.toUpperCase()}\n\nType /menu to see all commands`
            });
        }

        if (connection === 'close') {
            const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
            const shouldReconnect = code !== DisconnectReason.loggedOut;
            console.log('Connection closed. Code:', code, 'Reconnecting:', shouldReconnect);
            if (shouldReconnect) {
                setTimeout(startBot, 3000);
            } else {
                console.log('Logged out. Delete sessions/main folder and restart.');
            }
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message) continue;
            if (msg.key.fromMe && !config.ownerNumber.includes(msg.key.remoteJid?.replace('@s.whatsapp.net', ''))) continue;
            await handleCommand(sock, msg, config);
        }
    });

    // Auto view status
    sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const msg of messages) {
            if (msg.key.remoteJid === 'status@broadcast' && config.autoViewStatus) {
                await sock.readMessages([msg.key]);
                if (config.autoStatusReact) {
                    await sock.sendMessage('status@broadcast', {
                        react: { text: '❤️', key: msg.key }
                    });
                }
            }
        }
    });

    // Anti-delete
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
                const content = deleted.msg.message?.conversation || deleted.msg.message?.extendedTextMessage?.text || '[media message]';
                await sock.sendMessage(from, {
                    text: `🗑️ *ANTI-DELETE ALERT*\n\n👤 Sender: @${sender.replace('@s.whatsapp.net', '')}\n💬 Deleted message:\n"${content}"`,
                    mentions: [sender]
                });
            }
        }
    });

    // Anti-call
    sock.ev.on('call', async (calls) => {
        if (!config.antiCall) return;
        for (const call of calls) {
            if (call.status === 'offer') {
                await sock.rejectCall(call.id, call.from);
                await sock.sendMessage(call.from, {
                    text: '❌ Calls are not allowed. The owner has disabled incoming calls.'
                });
            }
        }
    });

    return sock;
}

startBot().catch(console.error);
