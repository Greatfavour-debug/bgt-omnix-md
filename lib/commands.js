const config = require('../config');
const axios = require('axios');
const fs = require('fs-extra');

function getMessageContent(msg) {
    const type = Object.keys(msg.message)[0];
    return {
        type,
        text: type === 'conversation' ? msg.message.conversation
            : type === 'extendedTextMessage' ? msg.message.extendedTextMessage.text
            : type === 'imageMessage' ? msg.message.imageMessage.caption || ''
            : '',
        quoted: msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || null,
    };
}

async function handleCommand(sock, msg, config) {
    try {
        const from = msg.key.remoteJid;
        const isGroup = from.endsWith('@g.us');
        const sender = isGroup ? (msg.key.participant || msg.key.remoteJid) : from;
        const senderNum = sender.replace(/[^0-9]/g, '');
        const isOwner = config.ownerNumber.includes(senderNum);
        
        const { text: body, quoted } = getMessageContent(msg);
        if (!body) return;

        const isCmd = body.startsWith(config.prefix);
        if (!isCmd) return;

        const command = body.slice(config.prefix.length).trim().split(' ')[0].toLowerCase();
        const args = body.trim().split(' ').slice(1);
        const q = args.join(' ');

        const reply = async (text) => await sock.sendMessage(from, { text: String(text) }, { quoted: msg });
        const react = async (emoji) => await sock.sendMessage(from, { react: { text: emoji, key: msg.key } });

        if (command === 'menu') {
            await react('⚡');
            await reply(`╔══════════════════════╗\n║   BGT OMNIX MD       ║\n╚══════════════════════╝\n\n⚡ *Ping:* /ping\n🤖 *AI:* /ai <question>\n📥 *Download:* /ytmp3 <url>\n🎭 *Sticker:* Reply to img with /sticker\n\n> _Trillion Times Better._`);
            return;
        }

        if (command === 'ping') {
            const start = Date.now();
            await reply(`🏓 Pong! Speed: *${Date.now() - start}ms*`);
            return;
        }

        if (['ai', 'gpt', 'gemini'].includes(command)) {
            if (!q) return reply('Usage: /ai [question]');
            await react('🤖');
            if (!config.geminiKey) return reply('❌ Gemini API key not set in Render.');
            try {
                const { GoogleGenerativeAI } = require('@google/generative-ai');
                const genai = new GoogleGenerativeAI(config.geminiKey);
                const model = genai.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(q);
                await reply(`🤖 *BGT AI:*\n\n${result.response.text()}`);
            } catch (e) {
                await reply(`❌ AI Error: ${e.message}`);
            }
            return;
        }

        if (['translate', 'tr'].includes(command)) {
            if (!q) return reply('Usage: /translate <lang> <text>\nExample: /translate fr hello');
            const lang = args[0];
            const text = args.slice(1).join(' ');
            try {
                // Fixed translation using free API instead of broken npm package
                const res = await axios.get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${lang}`);
                await reply(`🌍 *Translation:* ${res.data.responseData.translatedText}`);
            } catch (e) {
                await reply('❌ Translation failed.');
            }
            return;
        }

        if (command === 'sticker') {
            if (!quoted) return reply('Reply to an image with /sticker');
            await react('🎭');
            try {
                const media = await sock.downloadMediaMessage(msg.message.extendedTextMessage.contextInfo.quotedMessage);
                await sock.sendMessage(from, { sticker: media }, { quoted: msg });
            } catch (e) {
                await reply(`❌ Failed to create sticker.`);
            }
            return;
        }

    } catch (err) {
        console.error(err);
    }
}

module.exports = { handleCommand };
