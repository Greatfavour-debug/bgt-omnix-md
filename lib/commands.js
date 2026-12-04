const config = require('../config');
const axios = require('axios');

function getMessageContent(msg) {
    const type = Object.keys(msg.message)[0];
    return {
        type,
        text: type === 'conversation' ? msg.message.conversation : type === 'extendedTextMessage' ? msg.message.extendedTextMessage.text : '',
        quoted: msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || null,
    };
}

async function handleCommand(sock, msg, config) {
    try {
        const from = msg.key.remoteJid;
        const sender = from.endsWith('@g.us') ? (msg.key.participant || from) : from;
        const senderNum = sender.replace(/[^0-9]/g, '');
        
        const { text: body } = getMessageContent(msg);
        if (!body || !body.startsWith(config.prefix)) return;

        const command = body.slice(config.prefix.length).trim().split(' ')[0].toLowerCase();
        const args = body.trim().split(' ').slice(1);
        const q = args.join(' ');

        const reply = async (text) => await sock.sendMessage(from, { text: String(text) }, { quoted: msg });
        const react = async (emoji) => await sock.sendMessage(from, { react: { text: emoji, key: msg.key } });

        if (command === 'menu') {
            await react('⚡');
            await reply(`╔══════════════════════╗\n║   BGT OMNIX MD       ║\n╚══════════════════════╝\n\n⚡ /ping\n🤖 /ai <question>\n📊 /poll\n🔘 /buttons\n📋 /list\n\n> _Trillion Times Better._`);
            return;
        }

        if (command === 'ping') {
            await reply(`🏓 Pong! Speed: *${Date.now() - msg.messageTimestamp * 1000}ms*`);
            return;
        }

        // --- INTERACTIVE BUTTONS (FROM YOUR DOCS) ---
        if (command === 'buttons') {
            await sock.sendMessage(from, {
                text: 'Choose an option below:',
                footer: 'BGT OMNIX MD',
                buttons: [
                    { buttonId: 'id1', buttonText: { displayText: 'Option 1' }, type: 1 },
                    { buttonId: 'id2', buttonText: { displayText: 'Option 2' }, type: 1 }
                ],
                headerType: 1
            }, { quoted: msg });
            return;
        }

        // --- INTERACTIVE LIST MENU ---
        if (command === 'list') {
            await sock.sendMessage(from, {
                text: 'Pick from the menu',
                buttonText: 'Open Menu',
                sections: [{
                    title: 'Main Menu',
                    rows: [
                        { title: '🎵 Music', rowId: 'music' },
                        { title: '🎥 Video', rowId: 'video' },
                        { title: '📊 Poll', rowId: 'poll' }
                    ]
                }]
            }, { quoted: msg });
            return;
        }

        // --- POLLS ---
        if (command === 'poll') {
            await sock.sendMessage(from, {
                poll: { name: 'Favorite Color?', values: ['Red', 'Blue', 'Green'], selectableCount: 1 }
            }, { quoted: msg });
            return;
        }

        // --- AI ---
        if (['ai', 'gpt'].includes(command)) {
            if (!q) return reply('Usage: /ai [question]');
            await react('🤖');
            if (!config.geminiKey) return reply('❌ Gemini API key missing on Render.');
            try {
                const { GoogleGenerativeAI } = require('@google/generative-ai');
                const genai = new GoogleGenerativeAI(config.geminiKey);
                const model = genai.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(q);
                await reply(`🤖 *BGT AI:*\n\n${result.response.text()}`);
            } catch (e) {
                await reply(`❌ AI Error.`);
            }
            return;
        }
    } catch (err) {
        console.error(err);
    }
}
module.exports = { handleCommand };
