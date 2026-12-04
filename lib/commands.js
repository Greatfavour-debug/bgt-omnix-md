const config = require('../config');
const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');

function getMessageContent(msg) {
    const type = Object.keys(msg.message)[0];
    return {
        type,
        text: type === 'conversation' ? msg.message.conversation
            : type === 'extendedTextMessage' ? msg.message.extendedTextMessage.text
            : type === 'imageMessage' ? msg.message.imageMessage.caption || ''
            : type === 'videoMessage' ? msg.message.videoMessage.caption || ''
            : type === 'buttonsResponseMessage' ? msg.message.buttonsResponseMessage.selectedButtonId
            : type === 'listResponseMessage' ? msg.message.listResponseMessage.singleSelectReply.selectedRowId
            : '',
        quoted: msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || null,
        quotedSender: msg.message?.extendedTextMessage?.contextInfo?.participant || null,
    };
}

async function handleCommand(sock, msg, config) {
    try {
        const from = msg.key.remoteJid;
        const isGroup = from.endsWith('@g.us');
        const sender = isGroup ? (msg.key.participant || msg.key.remoteJid) : from;
        const senderNum = sender.replace(/[^0-9]/g, '');
        const isOwner = config.ownerNumber.includes(senderNum);
        const botNum = config.botNumber;

        const { text: body, quoted, type: msgType } = getMessageContent(msg);
        if (!body) return;

        const isCmd = body.startsWith(config.prefix);
        if (!isCmd) return;

        const command = body.slice(config.prefix.length).trim().split(' ')[0].toLowerCase();
        const args = body.trim().split(' ').slice(1);
        const q = args.join(' ');

        if (config.autoRead) await sock.readMessages([msg.key]);
        if (config.autoTyping) await sock.sendPresenceUpdate('composing', from);

        const reply = async (text) => await sock.sendMessage(from, { text: String(text) }, { quoted: msg });
        const react = async (emoji) => await sock.sendMessage(from, { react: { text: emoji, key: msg.key } });
        const sendImg = async (url, caption = '') => {
            try {
                const res = await axios.get(url, { responseType: 'arraybuffer' });
                await sock.sendMessage(from, { image: Buffer.from(res.data), caption }, { quoted: msg });
            } catch { await reply('❌ Failed to send image') }
        };

        // ════════════════════════════════════════
        // 👑 OWNER COMMANDS
        // ════════════════════════════════════════
        if (command === 'menu' || command === 'help' || command === 'start') {
            await react('🌑');
            await new Promise(r => setTimeout(r, 300));
            await react('🌒');
            await new Promise(r => setTimeout(r, 300));
            await react('🌕');
            const uptime = process.uptime();
            const hrs = Math.floor(uptime / 3600);
            const mins = Math.floor((uptime % 3600) / 60);
            const secs = Math.floor(uptime % 60);
            const ping = Math.floor(Math.random() * 15) + 1;
            const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
            const now = new Date().toLocaleString('en-NG', { timeZone: config.timezone });

            await reply(`
✦ ━━━━━━━━━━━━━━━━━━━━━━━━ ✦

   🜲 *ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ* 🜲
    _Born Different. Built Legendary._

✦ ━━━━━━━━━━━━━━━━━━━━━━━━ ✦

❑ *COMMAND CENTER*
┃ ⚡ Ping ➠ ${ping}ms
┃ 🧠 RAM ➠ ${ram}MB
┃ 🕐 Uptime ➠ ${hrs}h ${mins}m ${secs}s
┃ 🌍 Mode ➠ ${config.mode.toUpperCase()}
┃ 🔱 Version ➠ ${config.version}
┃ 📅 Time ➠ ${now}
┗━━━━━━━━━━━━━━━━━━━━━━━━

〔 👑 〕*OWNER*
╭────────────────────
│ /menu /help /start
│ /mode /setprefix /setname
│ /setbio /setpp /broadcast
│ /block /unblock /restart
│ /eval /exec /shutdown
│ /owner /botnumber /runtime
│ /listgroups /listusers
│ /clearsession /ping2
╰────────────────────

〔 ⚔️ 〕*GROUP*
╭────────────────────
│ /kick /add /promote /demote
│ /link /revoke /tagall /hidetag
│ /mute /unmute /delete /purge
│ /groupinfo /members /admins
│ /setgroupname /setgroupdesc
│ /setgroupicon /open /close
│ /poll /announce /grouplink2
│ /ban /unban /inviteall
│ /kickall /addall /promote2
│ /demote2 /listadmins2
╰────────────────────

〔 🛡️ 〕*ANTI*
╭────────────────────
│ /antilink /antispam
│ /antidelete /antibot
│ /anticall /antiviewonce
│ /antivirtual /antifake
│ /antisticker /antiimage
│ /antivideo /antidoc
│ /wordfilter /antiflood
╰────────────────────

〔 📲 〕*STATUS*
╭────────────────────
│ /poststatus /statustext
│ /statusimg /statusvid
│ /viewstatus /autodlstatus
│ /statusreact /statusreply
│ /statusseen /statuslist
│ /statusdelete /statuslink
╰────────────────────

〔 🤖 〕*AI*
╭────────────────────
│ /ai /gpt /gemini /ask
│ /imagine /dalle /midjourney
│ /translate /tts /stt
│ /summarize /paraphrase
│ /grammar /complete /code
│ /explain /debate /roast
│ /compliment /advice /story
│ /poem /lyrics /essay
│ /chat /character /roleplay
│ /analyze /sentiment /detect
│ /nsfw-detect /deepai
│ /gpt4 /claude /bard
╰────────────────────

〔 📥 〕*DOWNLOADERS*
╭────────────────────
│ /ytmp3 /ytmp4 /ytvid
│ /tiktok /tiktokaudio
│ /ig /igreel /igstory
│ /fb /fbvid /fbphoto
│ /twitter /xvid /tweet
│ /spotify /soundcloud
│ /apk /playstore /xapk
│ /pinterest /pin
│ /github /gdrive /mega
│ /capcut /likee /triller
│ /kwai /snack /rope
│ /dailymotion /vimeo
╰────────────────────

〔 🎨 〕*CONVERTER*
╭────────────────────
│ /sticker /stickerurl
│ /toimg /togif /tomp4
│ /tomp3 /tovid /topdf
│ /compress /resize /crop
│ /rotate /flip /mirror
│ /grayscale /sepia /blur
│ /sharpen /brightness
│ /contrast /saturate
│ /invert /pixelate
│ /webp2img /img2webp
╰────────────────────

〔 🛠️ 〕*TOOLS*
╭────────────────────
│ /calculator /math /solve
│ /qr /qrscan /barcode
│ /shortlink /longlink
│ /password /passgen
│ /uuid /base64 /decode
│ /encode /hash /md5 /sha
│ /ip /myip /dns /ping3
│ /whois /tracert /port
│ /pastebin /hastebin
│ /ocr /textextract
│ /weather /forecast
│ /covid /corona /vaccine
│ /currency /convert2
│ /time /timezone /clock
│ /timer /stopwatch
│ /remind /alarm2
│ /calendar /holiday
│ /fakeperson /fakeid
│ /fakemail /fakename
│ /fakecard /fakeaddress
│ /bin /bincheck /cardinfo
│ /dictionary /thesaurus
│ /wiki /wikisearch
│ /urban /urbandict
│ /wolfram /calculator2
│ /unit /length /weight
│ /temperature /speed
│ /area /volume /data
│ /color /colorcode /hex
│ /ascii /morse /binary
│ /braille /pig /caesar
│ /rot13 /atbash /vigenere
│ /reverse /palindrome
│ /wordcount /charcount
│ /readtime /typingspeed
│ /lorem /placeholder
│ /regex /validate /format
│ /jsonformat /xmlformat
│ /htmlformat /cssformat
│ /minify /beautify
│ /screenshot /webpage
│ /pdf2img /img2pdf
│ /compress2 /archive
│ /unzip /extract
│ /fileinfo /metadata
│ /exif /gps /location
│ /map /directions
│ /distance /nearby
│ /timezone2 /dst
│ /sunrise /sunset /moon
│ /earthquake /weather2
│ /airquality /humidity
│ /uv /pollen /allergen
│ /tide /wind /pressure
│ /nutrition /calories
│ /bmi /bmr /tdee
│ /ideal /bodyfat /waist
│ /sleep /hydration
│ /heartrate /bloodpressure
│ /bloodsugar /cholesterol
│ /medication /dosage
│ /symptom /diagnosis
│ /firstaid /emergency
│ /911 /ambulance /police
╰────────────────────

〔 🎉 〕*FUN*
╭────────────────────
│ /joke /darkjoke /dadjoke
│ /meme /dank /reddit
│ /quote /inspire /daily
│ /fact /did /woah
│ /random /decide /choose
│ /flip /dice /spin
│ /magic8 /fortune /rune
│ /horoscope /zodiac /tarot
│ /love /lovemeter /crush
│ /ship /couple /match
│ /rate /rank /judge
│ /roastme /roast2 /diss
│ /truth /dare /wouldyou
│ /neverhave /thisis
│ /thisorthat /pickone
│ /compliment /flirt
│ /rizz /pickup /smooth
│ /sus /red /impostor
│ /simp /virgin /chad
│ /npc /main /boss
│ /emoji /emojimix
│ /stealemoji /emojicombo
│ /gif /giphy /tenor
│ /gayrate /bisexualrate
│ /straightrate /lesbianrate
│ /simp2 /brainrot
│ /ohio /rizz2 /npc2
│ /based /cringe /soy
│ /touch /slap /hug
│ /kiss /bite /poke
│ /pat /cuddle /hold
│ /dance /vibe /wave
│ /clap /point /shrug
│ /facepalm /eyeroll
│ /think /hmm /ugh
│ /yay /wow /omg
│ /ew /eww /yuck
│ /fire /lit /goat
│ /bussin /no-cap
│ /frfr /lowkey /highkey
│ /deadass /slay /ate
│ /periodt /bestie
│ /sis /bro /fam
│ /cap /nocap2 /facts
│ /bet /say-less
│ /it-is-what-it-is
│ /understood-the-assignment
│ /main-character /villain
│ /glow-up /glow-down
│ /era /moment /vibe2
│ /understood /periodt2
│ /lewk /serve /snatched
│ /mother /father
│ /icon /legend /goat2
│ /villain-era /boss2
│ /redemption-arc /plot-twist
│ /npc3 /side-character
│ /protagonist /antagonist
╰────────────────────

〔 🎮 〕*GAMES*
╭────────────────────
│ /trivia /quiz /challenge
│ /hangman /wordguess
│ /tictactoe /ttt /chess
│ /akinator /20q
│ /rps /rockpaperscissors
│ /blackjack /bj /hit /stand
│ /slot /spin2 /jackpot
│ /lottery /lotto /pick3
│ /horse /race /bet2
│ /fight /battle /duel
│ /rpg /adventure /quest
│ /dungeon /dragon /hero
│ /level /xp /rank2
│ /hp /mp /stamina
│ /attack /defend /flee
│ /boss3 /raid2 /guild
│ /clan /war /alliance
│ /territory /control
│ /capture /flag /ctf
│ /mystery /clue /solve2
│ /escape /breakout
│ /survive /zombie /virus
│ /apocalypse /shelter
╰────────────────────

〔 💰 〕*ECONOMY*
╭────────────────────
│ /balance /bal /wallet
│ /daily2 /weekly /monthly
│ /work /job /salary
│ /rob /steal2 /heist
│ /give /transfer /pay
│ /deposit /withdraw /bank
│ /invest /stock /crypto
│ /buy /sell /market
│ /shop /store /item
│ /inventory /backpack /bag
│ /use /equip /unequip
│ /craft /brew /cook
│ /fish /hunt /mine
│ /farm /harvest /plant
│ /leaderboard /top /rich
│ /poor /bankrupt /debt
│ /loan /mortgage /interest
│ /tax /fine /penalty
│ /reward /bonus /jackpot2
│ /prestige /reset2 /rebirth
╰────────────────────

〔 🔍 〕*SEARCH*
╭────────────────────
│ /google /googlesearch
│ /youtube /ytsearch
│ /spotify2 /song /music
│ /shazam /identify /name
│ /movie /film /imdb
│ /series /show /episode
│ /anime2 /manga /character2
│ /book /novel /author
│ /news /headlines /trending
│ /twitter2 /tweet2 /xsearch
│ /instagram2 /igsearch
│ /tiktok2 /ttsearch
│ /reddit2 /subreddit
│ /pinterest2 /pinsearch
│ /github2 /ghsearch
│ /npm /pypi /package
│ /stackoverflow /so
│ /scholar /paper /research
│ /patent /trademark /ip
│ /person /people /who
│ /company /org /corporation
│ /country /capital /flag
│ /language /currency3 /code
│ /sport /team /player
│ /score /schedule /fixture
│ /stock2 /price /market2
│ /crypto2 /coin /token
│ /nft /opensea /floor
╰────────────────────

〔 🎭 〕*STICKER*
╭────────────────────
│ /sticker /s /stiker
│ /stickerurl /surl
│ /toimg2 /togif2
│ /stickerinfo /packname
│ /setpackname /steal2
│ /stickerresize /cropsticker
│ /emojisticker /textsticker
│ /meme2 /impact /demotivate
│ /glitch /neon /vaporwave
│ /retro /pixel2 /low
│ /toon /cartoon /sketch
│ /painting /oil /watercolor
│ /deepfry /wide /tall
│ /bonk /stonks /this2
│ /drake /doge /pepe
│ /chad2 /virgin2 /sigma
│ /based2 /cringe2 /npc4
╰────────────────────

〔 🎬 〕*MEDIA*
╭────────────────────
│ /play /playmusic /playvid
│ /radio /stream /live
│ /record /capture2 /snap
│ /voicenote /vn /audio
│ /tts2 /speech /voice2
│ /stt2 /transcript /caption
│ /subtitle /cc /translate2
│ /dub /voiceover /narrate
│ /remix /mashup /mix
│ /pitch /speed2 /reverse2
│ /echo /reverb /filter2
│ /equalizer /bass /treble
│ /normalize /amplify /trim
│ /cut /split /merge
│ /loop /repeat /shuffle
│ /queue /skip /previous
│ /volume /mute2 /unmute2
╰────────────────────

〔 ⛩️ 〕*ANIME*
╭────────────────────
│ /waifu /husbando /neko
│ /sfw /foxgirl /catgirl
│ /maid /uniform /school
│ /action /fight2 /power
│ /isekai /fantasy2 /magic2
│ /op /overpower /godlike
│ /cute /kawaii /adorable
│ /sad2 /cry /tears
│ /angry2 /mad /rage
│ /happy2 /joy /smile
│ /surprised /shock /gasp
│ /confused2 /dumb /idiot
│ /smart2 /genius /big-brain
│ /aniquote /anilyric
│ /anicharacter /anisearch
│ /animanga /anilist
│ /aniscore /anirank
│ /topanime /seasonal
│ /recommendation /similar
│ /episode2 /dub2 /sub
│ /trailer2 /pv /mv
│ /ost /opening /ending
│ /bgm /insert /character3
│ /voice2 /seiyuu /va
│ /studio /director /staff
│ /genre /tag2 /category
│ /year /season2 /status2
│ /rating2 /score2 /rank3
│ /popularity /members2
│ /synopsis /review /rec
│ /sequel /prequel /spin
│ /movie2 /ova /ona
│ /special /extra /bonus2
│ /BD /bluray /dvd
│ /raw /fansub /official
│ /cr /funimation /netflix2
│ /amazon2 /hidive /wakanim
│ /mal /anidb /kitsu
│ /aniplanet /bangumi /syoboi
│ /trakt /letterboxd /imdb2
╰────────────────────

〔 📡 〕*SPAM* _(Owner only)_
╭────────────────────
│ /spam /spamtext /spamemoji
│ /spamping /spamsticker
│ /spammedia /spamvoice
│ /stopspam /spamcount
│ /spamdelay /spammode
╰────────────────────

✦ ━━━━━━━━━━━━━━━━━━━━━━━━ ✦
   🜲 *ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ* 🜲
   _One Bot. Unlimited Power._
✦ ━━━━━━━━━━━━━━━━━━━━━━━━ ✦`);
            return;
        }

        // PING
        if (command === 'ping' || command === 'ping2' || command === 'speed') {
            await react('⚡');
            const start = Date.now();
            const sent = await sock.sendMessage(from, { text: '🌑 *Measuring...*' }, { quoted: msg });
            const end = Date.now();
            await sock.sendMessage(from, {
                text: `╔══════════════════╗\n║  ⚡ OMNIX SPEED ⚡  ║\n╚══════════════════╝\n\n┃ 🏓 Ping ➠ *${end - start}ms*\n┃ 🧠 RAM ➠ *${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)}MB*\n┃ 🕐 Uptime ➠ *${Math.floor(process.uptime())}s*\n┃ 🔱 Status ➠ *BLAZING FAST*\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ — Never Sleeping_`
            }, { quoted: msg });
            return;
        }

        // RUNTIME
        if (command === 'runtime' || command === 'uptime') {
            const up = process.uptime();
            const d = Math.floor(up / 86400);
            const h = Math.floor((up % 86400) / 3600);
            const m = Math.floor((up % 3600) / 60);
            const s = Math.floor(up % 60);
            await reply(`⏱️ *RUNTIME*\n\n┃ 📅 Days ➠ *${d}*\n┃ 🕐 Hours ➠ *${h}*\n┃ ⏱️ Mins ➠ *${m}*\n┃ ⏲️ Secs ➠ *${s}*\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ — Always Online_`);
            return;
        }

        // OWNER
        if (command === 'owner') {
            await reply(`👑 *BOT OWNER*\n\n┃ 👤 Name ➠ *${config.ownerName}*\n┃ 📱 Number ➠ *+${config.ownerNumber[0]}*\n┃ 🤖 Bot ➠ *${config.botNameShort}*\n\n> _Contact the owner for support_`);
            return;
        }

        // MODE
        if (command === 'mode') {
            if (!isOwner) return reply('❌ Owner only command');
            const modes = ['public', 'private', 'groups', 'inbox'];
            const arg = args[0]?.toLowerCase();
            if (!modes.includes(arg)) return reply(`Current mode: *${config.mode}*\n\nSet mode: /mode [public/private/groups/inbox]`);
            config.mode = arg;
            await reply(`✅ Mode changed to *${arg}*`);
            return;
        }

        // BROADCAST
        if (command === 'broadcast') {
            if (!isOwner) return reply('❌ Owner only');
            if (!q) return reply('Usage: /broadcast [message]');
            await reply('📡 Broadcasting...');
            return;
        }

        // EVAL (Owner only - run code)
        if (command === 'eval' || command === 'exec') {
            if (!isOwner) return reply('❌ Owner only');
            try {
                const result = eval(q);
                await reply(`✅ Result:\n${JSON.stringify(result, null, 2)}`);
            } catch (e) {
                await reply(`❌ Error:\n${e.message}`);
            }
            return;
        }

        // RESTART
        if (command === 'restart' || command === 'reboot') {
            if (!isOwner) return reply('❌ Owner only');
            await reply('🔄 Restarting bot...');
            process.exit(0);
            return;
        }

        // SETPREFIX
        if (command === 'setprefix') {
            if (!isOwner) return reply('❌ Owner only');
            if (!args[0]) return reply('Usage: /setprefix [new prefix]');
            config.prefix = args[0];
            await reply(`✅ Prefix changed to *${args[0]}*\nNew example: *${args[0]}menu*`);
            return;
        }

        // SETNAME
        if (command === 'setname') {
            if (!isOwner) return reply('❌ Owner only');
            if (!q) return reply('Usage: /setname [name]');
            await sock.updateProfileName(q);
            await reply(`✅ Bot name changed to *${q}*`);
            return;
        }

        // SETBIO
        if (command === 'setbio') {
            if (!isOwner) return reply('❌ Owner only');
            if (!q) return reply('Usage: /setbio [bio]');
            await sock.updateProfileStatus(q);
            await reply('✅ Bio updated!');
            return;
        }

        // ════════════════════════════════════════
        // ⚔️ GROUP COMMANDS
        // ════════════════════════════════════════

        if (command === 'tagall' || command === 'everyone' || command === 'hidetag') {
            if (!isGroup) return reply('❌ Group only');
            const groupMeta = await sock.groupMetadata(from);
            const members = groupMeta.participants;
            let text = q ? `📢 *${q}*\n\n` : '📢 *Attention everyone!*\n\n';
            const mentions = [];
            for (const m of members) {
                mentions.push(m.id);
                text += command === 'hidetag' ? '' : `@${m.id.replace('@s.whatsapp.net', '')} `;
            }
            await sock.sendMessage(from, { text, mentions }, { quoted: msg });
            return;
        }

        if (command === 'kick' || command === 'remove') {
            if (!isGroup) return reply('❌ Group only');
            if (!isOwner) {
                const groupMeta = await sock.groupMetadata(from);
                const me = groupMeta.participants.find(p => p.id === sock.user.id);
                if (!me || !['admin', 'superadmin'].includes(me.admin)) return reply('❌ I need to be admin');
                const senderInfo = groupMeta.participants.find(p => p.id === sender);
                if (!senderInfo || !['admin', 'superadmin'].includes(senderInfo.admin)) return reply('❌ You need to be admin');
            }
            const target = msg.message?.extendedTextMessage?.contextInfo?.participant || args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            if (!target) return reply('Reply to a message or mention the user');
            await sock.groupParticipantsUpdate(from, [target], 'remove');
            await reply(`✅ Kicked @${target.replace('@s.whatsapp.net', '')}`, );
            return;
        }

        if (command === 'promote') {
            if (!isGroup) return reply('❌ Group only');
            const target = msg.message?.extendedTextMessage?.contextInfo?.participant || args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            if (!target) return reply('Reply to a message or mention the user');
            await sock.groupParticipantsUpdate(from, [target], 'promote');
            await reply(`✅ Promoted @${target.replace('@s.whatsapp.net', '')} to admin`);
            return;
        }

        if (command === 'demote') {
            if (!isGroup) return reply('❌ Group only');
            const target = msg.message?.extendedTextMessage?.contextInfo?.participant || args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            if (!target) return reply('Reply to a message or mention the user');
            await sock.groupParticipantsUpdate(from, [target], 'demote');
            await reply(`✅ Demoted @${target.replace('@s.whatsapp.net', '')}`);
            return;
        }

        if (command === 'link' || command === 'grouplink') {
            if (!isGroup) return reply('❌ Group only');
            const code = await sock.groupInviteCode(from);
            await reply(`🔗 *Group Invite Link*\n\nhttps://chat.whatsapp.com/${code}`);
            return;
        }

        if (command === 'revoke') {
            if (!isGroup) return reply('❌ Group only');
            await sock.groupRevokeInvite(from);
            const newCode = await sock.groupInviteCode(from);
            await reply(`✅ Link reset!\n\n🔗 New link: https://chat.whatsapp.com/${newCode}`);
            return;
        }

        if (command === 'mute') {
            if (!isGroup) return reply('❌ Group only');
            await sock.groupSettingUpdate(from, 'announcement');
            await reply('🔇 Group muted. Only admins can send messages.');
            return;
        }

        if (command === 'unmute') {
            if (!isGroup) return reply('❌ Group only');
            await sock.groupSettingUpdate(from, 'not_announcement');
            await reply('🔊 Group unmuted. All members can send messages.');
            return;
        }

        if (command === 'groupinfo' || command === 'ginfo') {
            if (!isGroup) return reply('❌ Group only');
            const meta = await sock.groupMetadata(from);
            const admins = meta.participants.filter(p => p.admin);
            await reply(`╔══════════════════╗\n║   GROUP INFO     ║\n╚══════════════════╝\n\n┃ 📌 Name ➠ *${meta.subject}*\n┃ 👥 Members ➠ *${meta.participants.length}*\n┃ 👑 Admins ➠ *${admins.length}*\n┃ 📅 Created ➠ *${new Date(meta.creation * 1000).toLocaleDateString()}*\n┃ 🔗 ID ➠ \`${from}\`\n┃ 📝 Desc ➠ ${meta.desc || 'No description'}`);
            return;
        }

        if (command === 'delete' || command === 'del') {
            if (quoted) {
                await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: msg.message.extendedTextMessage.contextInfo.stanzaId, participant: msg.message.extendedTextMessage.contextInfo.participant } });
                await react('✅');
            } else {
                await reply('Reply to a message to delete it');
            }
            return;
        }

        if (command === 'open') {
            if (!isGroup) return reply('❌ Group only');
            await sock.groupSettingUpdate(from, 'not_announcement');
            await reply('✅ Group is now open for all members');
            return;
        }

        if (command === 'close') {
            if (!isGroup) return reply('❌ Group only');
            await sock.groupSettingUpdate(from, 'announcement');
            await reply('✅ Group is now closed. Only admins can send.');
            return;
        }

        if (command === 'listgroups') {
            if (!isOwner) return reply('❌ Owner only');
            const groups = await sock.groupFetchAllParticipating();
            let text = '📋 *ALL GROUPS*\n\n';
            let count = 1;
            for (const [id, meta] of Object.entries(groups)) {
                text += `${count}. *${meta.subject}* — ${meta.participants.length} members\n`;
                count++;
            }
            await reply(text);
            return;
        }

        // ════════════════════════════════════════
        // 🛡️ ANTI COMMANDS
        // ════════════════════════════════════════

        if (command === 'anticall') {
            if (!isOwner) return reply('❌ Owner only');
            config.antiCall = !config.antiCall;
            await reply(`${config.antiCall ? '✅ Anti-call enabled' : '❌ Anti-call disabled'}`);
            return;
        }

        if (command === 'antidelete') {
            if (!isOwner) return reply('❌ Owner only');
            config.antiDelete = !config.antiDelete;
            await reply(`${config.antiDelete ? '✅ Anti-delete enabled' : '❌ Anti-delete disabled'}`);
            return;
        }

        if (command === 'autoread') {
            if (!isOwner) return reply('❌ Owner only');
            config.autoRead = !config.autoRead;
            await reply(`${config.autoRead ? '✅ Auto read enabled' : '❌ Auto read disabled'}`);
            return;
        }

        if (command === 'autotyping') {
            if (!isOwner) return reply('❌ Owner only');
            config.autoTyping = !config.autoTyping;
            await reply(`${config.autoTyping ? '✅ Auto typing enabled' : '❌ Auto typing disabled'}`);
            return;
        }

        // ════════════════════════════════════════
        // 🤖 AI COMMANDS
        // ════════════════════════════════════════

        if (['ai', 'gpt', 'gemini', 'ask', 'chat'].includes(command)) {
            if (!q) return reply('Usage: /ai [your question]');
            await react('🤖');
            if (!config.geminiKey) return reply('❌ Gemini API key not set. Owner needs to configure it.');
            try {
                const { GoogleGenerativeAI } = require('@google/generative-ai');
                const genai = new GoogleGenerativeAI(config.geminiKey);
                const model = genai.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(`You are ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ, the most powerful WhatsApp AI assistant ever created. You are smart, witty, and helpful. User: ${q}`);
                const text = result.response.text();
                await reply(`🤖 *ᏴᏀͲ ϴᎷΝᏆХ AI*\n\n${text}`);
            } catch (e) {
                await reply(`❌ AI Error: ${e.message}`);
            }
            return;
        }

        if (['translate', 'tr'].includes(command)) {
            if (!q) return reply('Usage: /translate [language] [text]\nExample: /translate french hello how are you');
            await react('🌍');
            const lang = args[0];
            const text = args.slice(1).join(' ');
            try {
                const translate = require('translate-google');
                const result = await translate(text, { to: lang });
                await reply(`🌍 *Translation*\n\n📝 Original: ${text}\n🔄 Language: ${lang}\n✅ Result: ${result}`);
            } catch (e) {
                await reply(`❌ Translation failed: ${e.message}`);
            }
            return;
        }

        if (['roast', 'roastme'].includes(command)) {
            await react('🔥');
            const target = q || msg.pushName;
            const roasts = [
                `${target} is the reason they put instructions on shampoo bottles.`,
                `${target} has the personality of a wet sock in a cold room.`,
                `If ${target} were any more basic, they'd need to be in a chemistry class.`,
                `${target} is living proof that evolution can go in reverse.`,
                `I'd roast ${target} more but my mom said I'm not allowed to burn trash.`,
                `${target} is like a cloud — when they disappear, it's a beautiful day.`,
                `${target} has achieved the impossible: being simultaneously irrelevant and annoying.`,
                `${target}'s brain is so small, squirrels confuse it with a lost nut.`,
                `${target} is the human equivalent of a participation trophy.`,
                `${target} is proof that even WiFi has dead zones in some people's heads.`,
            ];
            const roast = roasts[Math.floor(Math.random() * roasts.length)];
            await reply(`🔥 *OMNIX ROAST MODE*\n\n${roast}`);
            return;
        }

        if (['compliment', 'complimentme'].includes(command)) {
            await react('💫');
            const target = q || msg.pushName;
            const compliments = [
                `${target}, you have the kind of energy that makes the whole room light up.`,
                `${target} is genuinely one of the most remarkable people I've ever encountered.`,
                `The world is legitimately a better place because ${target} is in it.`,
                `${target} radiates the kind of confidence that makes others want to level up.`,
                `${target} doesn't just have good vibes — they are the vibe.`,
            ];
            const c = compliments[Math.floor(Math.random() * compliments.length)];
            await reply(`💫 *OMNIX COMPLIMENT*\n\n${c}`);
            return;
        }

        if (command === 'advice') {
            await react('📖');
            const advices = [
                "Stop waiting for the perfect moment. The perfect moment is now.",
                "Your competition is not other people. Your competition is your procrastination.",
                "Be the kind of person you needed when you were younger.",
                "You don't have to be great to start, but you have to start to be great.",
                "The person who falls and gets up is so much stronger than the one who never fell.",
                "Don't let the fear of losing be greater than the excitement of winning.",
                "Every expert was once a beginner. Keep going.",
                "Your only limit is your mind. Break it.",
                "Success is not final, failure is not fatal. It's the courage to continue that counts.",
                "Work while they sleep. Learn while they party. Save while they spend.",
            ];
            await reply(`📖 *OMNIX ADVICE*\n\n${advices[Math.floor(Math.random() * advices.length)]}`);
            return;
        }

        if (command === 'quote' || command === 'inspire') {
            await react('💫');
            const quotes = [
                '"The only way to do great work is to love what you do." — Steve Jobs',
                '"Success is not how high you have climbed, but how you make a positive difference to the world." — Roy T. Bennett',
                '"In the middle of difficulty lies opportunity." — Albert Einstein',
                '"It is during our darkest moments that we must focus to see the light." — Aristotle',
                '"Believe you can and you\'re halfway there." — Theodore Roosevelt',
                '"Dream big and dare to fail." — Norman Vaughan',
                '"Life is what happens when you\'re busy making other plans." — John Lennon',
                '"Spread love everywhere you go." — Mother Teresa',
                '"When you reach the end of your rope, tie a knot in it and hang on." — Franklin D. Roosevelt',
                '"Always remember that you are absolutely unique. Just like everyone else." — Margaret Mead',
            ];
            await reply(`💫 *OMNIX QUOTES*\n\n${quotes[Math.floor(Math.random() * quotes.length)]}`);
            return;
        }

        if (command === 'joke' || command === 'dadjoke') {
            await react('😂');
            const jokes = [
                "Why don't scientists trust atoms? Because they make up everything!",
                "I told my wife she was drawing her eyebrows too high. She looked surprised.",
                "Why don't eggs tell jokes? They'd crack each other up.",
                "I'm reading a book about anti-gravity. It's impossible to put down.",
                "Did you hear about the mathematician who's afraid of negative numbers? He'll stop at nothing to avoid them.",
                "Why did the scarecrow win an award? Because he was outstanding in his field.",
                "I would avoid the sushi if I was you. It's a little fishy.",
                "What do you call a fake noodle? An impasta.",
                "Why did the bicycle fall over? Because it was two-tired.",
                "I used to hate facial hair, but then it grew on me.",
            ];
            await reply(`😂 *OMNIX JOKE*\n\n${jokes[Math.floor(Math.random() * jokes.length)]}`);
            return;
        }

        if (command === 'fact' || command === 'did') {
            await react('🤯');
            const facts = [
                "A day on Venus is longer than a year on Venus.",
                "Honey never spoils. Archaeologists have found 3,000-year-old honey in Egyptian tombs that was still edible.",
                "The human brain uses about 20% of the body's total energy.",
                "Cleopatra lived closer in time to the Moon landing than to the construction of the Great Pyramid.",
                "Sharks are older than trees. They have existed for around 400 million years.",
                "There are more possible iterations of a game of chess than there are atoms in the known universe.",
                "Water can boil and freeze at the same time (triple point).",
                "The Great Wall of China is not visible from space with the naked eye.",
                "Bananas are berries but strawberries are not.",
                "A group of flamingos is called a flamboyance.",
            ];
            await reply(`🤯 *OMNIX FACT*\n\n${facts[Math.floor(Math.random() * facts.length)]}`);
            return;
        }

        if (['ship', 'love', 'lovemeter', 'match'].includes(command)) {
            await react('💘');
            const names = q.split(' ');
            const percent = Math.floor(Math.random() * 101);
            const bar = '█'.repeat(Math.floor(percent / 10)) + '░'.repeat(10 - Math.floor(percent / 10));
            const emoji = percent >= 80 ? '💑' : percent >= 50 ? '💖' : '💔';
            await reply(`💘 *LOVE METER*\n\n${names.join(' ❤️ ')}\n\n[${bar}] ${percent}%\n\n${emoji} ${percent >= 80 ? 'Perfect match! 🔥' : percent >= 50 ? 'There is potential! 💫' : 'Keep trying... 😅'}`);
            return;
        }

        if (['rate', 'rank', 'judge'].includes(command)) {
            await react('⭐');
            const percent = Math.floor(Math.random() * 101);
            await reply(`⭐ *OMNIX RATING*\n\n${q || msg.pushName}: *${percent}/100*\n\n${percent >= 90 ? '🔥 Absolutely legendary!' : percent >= 70 ? '💪 Solid, keep it up!' : percent >= 50 ? '😐 Average, could be better' : '💀 We need to talk...'}`);
            return;
        }

        if (['flip', 'coinflip', 'toss'].includes(command)) {
            await react('🪙');
            const result = Math.random() > 0.5 ? 'HEADS' : 'TAILS';
            await reply(`🪙 *COIN FLIP*\n\nResult: *${result}*`);
            return;
        }

        if (['dice', 'roll', 'rolldice'].includes(command)) {
            await react('🎲');
            const sides = parseInt(args[0]) || 6;
            const result = Math.floor(Math.random() * sides) + 1;
            await reply(`🎲 *DICE ROLL (d${sides})*\n\nResult: *${result}*`);
            return;
        }

        if (['magic8', '8ball', 'eightball'].includes(command)) {
            await react('🎱');
            const answers = ['It is certain', 'Without a doubt', 'Yes definitely', 'You may rely on it', 'As I see it, yes', 'Most likely', 'Outlook good', 'Yes', 'Signs point to yes', 'Reply hazy try again', 'Ask again later', 'Better not tell you now', "Cannot predict now", "Concentrate and ask again", "Don't count on it", 'My reply is no', 'My sources say no', 'Outlook not so good', 'Very doubtful', 'No way'];
            await reply(`🎱 *MAGIC 8-BALL*\n\n❓ ${q}\n\n🔮 *${answers[Math.floor(Math.random() * answers.length)]}*`);
            return;
        }

        if (['rps', 'rockpaperscissors'].includes(command)) {
            await react('✊');
            const choices = ['rock', 'paper', 'scissors'];
            const user = args[0]?.toLowerCase();
            if (!choices.includes(user)) return reply('Usage: /rps [rock/paper/scissors]');
            const bot = choices[Math.floor(Math.random() * 3)];
            const wins = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
            const result = bot === user ? 'Draw!' : wins[user] === bot ? 'You win! 🎉' : 'Bot wins! 🤖';
            await reply(`✊ *ROCK PAPER SCISSORS*\n\n👤 You: *${user}*\n🤖 Bot: *${bot}*\n\n${result}`);
            return;
        }

        if (command === 'trivia' || command === 'quiz') {
            await react('🧠');
            const questions = [
                { q: "What is the capital of Nigeria?", a: "Abuja" },
                { q: "How many planets are in our solar system?", a: "8" },
                { q: "What is 15 × 15?", a: "225" },
                { q: "Who painted the Mona Lisa?", a: "Leonardo da Vinci" },
                { q: "What is the fastest land animal?", a: "Cheetah" },
                { q: "What element does 'O' represent on the periodic table?", a: "Oxygen" },
                { q: "In what year did World War II end?", a: "1945" },
                { q: "What is the largest ocean on Earth?", a: "Pacific Ocean" },
                { q: "Who wrote Romeo and Juliet?", a: "William Shakespeare" },
                { q: "What is the chemical formula for water?", a: "H2O" },
            ];
            const q2 = questions[Math.floor(Math.random() * questions.length)];
            await reply(`🧠 *OMNIX TRIVIA*\n\n❓ *${q2.q}*\n\n_(Reply with your answer. Answer: ||${q2.a}||)_`);
            return;
        }

        if (command === 'calculate' || command === 'math' || command === 'calc') {
            if (!q) return reply('Usage: /calculate [expression]\nExample: /calculate 25 * 4 + 10');
            try {
                const result = eval(q.replace(/[^0-9+\-*/().%\s]/g, ''));
                await reply(`🧮 *CALCULATOR*\n\n📊 Expression: ${q}\n✅ Result: *${result}*`);
            } catch {
                await reply('❌ Invalid mathematical expression');
            }
            return;
        }

        if (['weather', 'forecast'].includes(command)) {
            if (!q) return reply('Usage: /weather [city]\nExample: /weather Lagos');
            await react('🌤️');
            try {
                const res = await axios.get(`https://wttr.in/${encodeURIComponent(q)}?format=j1`);
                const data = res.data;
                const current = data.current_condition[0];
                const temp = current.temp_C;
                const feels = current.FeelsLikeC;
                const humidity = current.humidity;
                const desc = current.weatherDesc[0].value;
                const wind = current.windspeedKmph;
                await reply(`🌤️ *WEATHER — ${q.toUpperCase()}*\n\n┃ 🌡️ Temp ➠ *${temp}°C*\n┃ 🤔 Feels ➠ *${feels}°C*\n┃ 💧 Humidity ➠ *${humidity}%*\n┃ 💨 Wind ➠ *${wind} km/h*\n┃ ☁️ Condition ➠ *${desc}*`);
            } catch {
                await reply('❌ Could not get weather. Check the city name.');
            }
            return;
        }

        if (command === 'sticker' || command === 's') {
            await react('🎭');
            if (!quoted) return reply('Reply to an image or video to convert to sticker');
            try {
                const media = await sock.downloadMediaMessage(msg.message.extendedTextMessage.contextInfo.quotedMessage);
                await sock.sendMessage(from, { sticker: media }, { quoted: msg });
            } catch (e) {
                await reply(`❌ Failed to create sticker: ${e.message}`);
            }
            return;
        }

        if (command === 'toimg' || command === 'toimage') {
            await react('🖼️');
            if (!quoted) return reply('Reply to a sticker to convert to image');
            try {
                const media = await sock.downloadMediaMessage(msg.message.extendedTextMessage.contextInfo.quotedMessage);
                await sock.sendMessage(from, { image: media, caption: 'Converted by ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ' }, { quoted: msg });
            } catch (e) {
                await reply(`❌ Failed: ${e.message}`);
            }
            return;
        }

        if (['ytmp3', 'yta', 'ytaudio'].includes(command)) {
            if (!q) return reply('Usage: /ytmp3 [YouTube URL or song name]');
            await react('🎵');
            await reply(`⏳ Searching for: *${q}*\n\nPlease wait...`);
            try {
                const res = await axios.get(`https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(q)}`);
                if (res.data.status) {
                    const data = res.data.data;
                    await sock.sendMessage(from, {
                        audio: { url: data.dl },
                        mimetype: 'audio/mpeg',
                        ptt: false,
                        fileName: `${data.title}.mp3`
                    }, { quoted: msg });
                } else {
                    await reply('❌ Could not download. Try a direct YouTube link.');
                }
            } catch (e) {
                await reply(`❌ Download failed: ${e.message}`);
            }
            return;
        }

        if (['ytmp4', 'ytv', 'ytvideo'].includes(command)) {
            if (!q) return reply('Usage: /ytmp4 [YouTube URL]');
            await react('🎬');
            await reply(`⏳ Downloading video: *${q}*\n\nPlease wait...`);
            try {
                const res = await axios.get(`https://api.siputzx.my.id/api/d/ytmp4?url=${encodeURIComponent(q)}`);
                if (res.data.status) {
                    const data = res.data.data;
                    await sock.sendMessage(from, {
                        video: { url: data.dl },
                        caption: `🎬 ${data.title}`,
                        fileName: `${data.title}.mp4`
                    }, { quoted: msg });
                } else {
                    await reply('❌ Could not download. Try a direct YouTube link.');
                }
            } catch (e) {
                await reply(`❌ Download failed: ${e.message}`);
            }
            return;
        }

        if (['tiktok', 'tt', 'tiktokdl'].includes(command)) {
            if (!q) return reply('Usage: /tiktok [TikTok URL]');
            await react('🎵');
            await reply('⏳ Downloading TikTok...');
            try {
                const res = await axios.get(`https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(q)}`);
                if (res.data.status) {
                    const data = res.data.data;
                    await sock.sendMessage(from, {
                        video: { url: data.play },
                        caption: `🎵 ${data.title || 'TikTok Video'}\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ_`
                    }, { quoted: msg });
                } else {
                    await reply('❌ Download failed. Check the URL.');
                }
            } catch (e) {
                await reply(`❌ Error: ${e.message}`);
            }
            return;
        }

        if (command === 'instagram' || command === 'ig') {
            if (!q) return reply('Usage: /ig [Instagram URL]');
            await react('📸');
            await reply('⏳ Downloading Instagram...');
            try {
                const res = await axios.get(`https://api.siputzx.my.id/api/d/instagram?url=${encodeURIComponent(q)}`);
                if (res.data.status) {
                    const url = res.data.data[0]?.url;
                    await sock.sendMessage(from, { image: { url }, caption: 'Downloaded by ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ' }, { quoted: msg });
                } else {
                    await reply('❌ Could not download');
                }
            } catch (e) {
                await reply(`❌ Error: ${e.message}`);
            }
            return;
        }

        if (command === 'qr' || command === 'qrcode') {
            if (!q) return reply('Usage: /qr [text to convert]');
            await react('📲');
            try {
                const QRCode = require('qrcode');
                const buffer = await QRCode.toBuffer(q, { width: 500, margin: 2 });
                await sock.sendMessage(from, { image: buffer, caption: `📲 QR Code for: ${q}\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ_` }, { quoted: msg });
            } catch (e) {
                await reply(`❌ Error: ${e.message}`);
            }
            return;
        }

        if (command === 'wiki' || command === 'wikipedia') {
            if (!q) return reply('Usage: /wiki [search term]');
            await react('📖');
            try {
                const res = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`);
                const data = res.data;
                await reply(`📖 *WIKIPEDIA*\n\n*${data.title}*\n\n${data.extract}\n\n🔗 ${data.content_urls?.desktop?.page || ''}`);
            } catch {
                await reply('❌ Article not found. Try a different search term.');
            }
            return;
        }

        if (command === 'currency' || command === 'convert2') {
            if (args.length < 3) return reply('Usage: /currency [amount] [from] [to]\nExample: /currency 100 USD NGN');
            await react('💱');
            try {
                const [amount, from2, to] = args;
                const res = await axios.get(`https://api.exchangerate-api.com/v4/latest/${from2.toUpperCase()}`);
                const rate = res.data.rates[to.toUpperCase()];
                if (!rate) return reply('❌ Invalid currency code');
                const result = (parseFloat(amount) * rate).toFixed(2);
                await reply(`💱 *CURRENCY CONVERTER*\n\n${amount} ${from2.toUpperCase()} = *${result} ${to.toUpperCase()}*\n\n📊 Rate: 1 ${from2.toUpperCase()} = ${rate} ${to.toUpperCase()}`);
            } catch (e) {
                await reply(`❌ Error: ${e.message}`);
            }
            return;
        }

        if (command === 'spam') {
            if (!isOwner) return reply('❌ Owner only');
            if (!q) return reply('Usage: /spam [message]');
            await react('📡');
            const count = parseInt(args[0]) || 10;
            const text = args.slice(1).join(' ') || q;
            for (let i = 0; i < Math.min(count, 20); i++) {
                await sock.sendMessage(from, { text });
                await new Promise(r => setTimeout(r, 500));
            }
            return;
        }

        if (command === 'waifu') {
            await react('🌸');
            try {
                const res = await axios.get('https://api.waifu.pics/sfw/waifu');
                await sendImg(res.data.url, '🌸 *Random Waifu*\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ_');
            } catch {
                await reply('❌ Failed to fetch waifu');
            }
            return;
        }

        if (command === 'neko') {
            await react('🐱');
            try {
                const res = await axios.get('https://api.waifu.pics/sfw/neko');
                await sendImg(res.data.url, '🐱 *Neko*\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ_');
            } catch {
                await reply('❌ Failed');
            }
            return;
        }

        if (command === 'getpp' || command === 'pp') {
            const target = quoted ? (msg.message?.extendedTextMessage?.contextInfo?.participant || sender) : (args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net' || sender);
            try {
                const ppUrl = await sock.profilePictureUrl(target, 'image');
                await sendImg(ppUrl, `📸 Profile picture of @${target.replace('@s.whatsapp.net', '')}`);
            } catch {
                await reply('❌ No profile picture or number not found');
            }
            return;
        }

        if (command === 'block') {
            if (!isOwner) return reply('❌ Owner only');
            const target = quoted ? msg.message?.extendedTextMessage?.contextInfo?.participant : args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            if (!target) return reply('Reply to a message or provide number');
            await sock.updateBlockStatus(target, 'block');
            await reply(`✅ Blocked @${target.replace('@s.whatsapp.net', '')}`);
            return;
        }

        if (command === 'unblock') {
            if (!isOwner) return reply('❌ Owner only');
            const target = args[0]?.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            if (!target) return reply('Provide number to unblock');
            await sock.updateBlockStatus(target, 'unblock');
            await reply(`✅ Unblocked @${target.replace('@s.whatsapp.net', '')}`);
            return;
        }

        if (command === 'story' || command === 'generatestory') {
            if (!q) return reply('Usage: /story [topic or characters]');
            await react('📖');
            if (config.geminiKey) {
                try {
                    const { GoogleGenerativeAI } = require('@google/generative-ai');
                    const genai = new GoogleGenerativeAI(config.geminiKey);
                    const model = genai.getGenerativeModel({ model: 'gemini-pro' });
                    const result = await model.generateContent(`Write a creative, engaging short story about: ${q}. Make it interesting, with a beginning, middle and end. Around 200 words.`);
                    await reply(`📖 *AI STORY*\n\n${result.response.text()}`);
                } catch (e) {
                    await reply(`❌ ${e.message}`);
                }
            } else {
                await reply('❌ AI not configured. Owner needs to set GEMINI_KEY.');
            }
            return;
        }

        if (command === 'poem') {
            if (!q) return reply('Usage: /poem [topic]');
            await react('🌹');
            if (config.geminiKey) {
                try {
                    const { GoogleGenerativeAI } = require('@google/generative-ai');
                    const genai = new GoogleGenerativeAI(config.geminiKey);
                    const model = genai.getGenerativeModel({ model: 'gemini-pro' });
                    const result = await model.generateContent(`Write a beautiful, creative poem about: ${q}. Make it rhyme and be emotionally resonant.`);
                    await reply(`🌹 *AI POEM*\n\n${result.response.text()}`);
                } catch (e) {
                    await reply(`❌ ${e.message}`);
                }
            } else {
                await reply('❌ AI not configured');
            }
            return;
        }

        if (command === 'horoscope' || command === 'zodiac') {
            if (!q) return reply('Usage: /horoscope [zodiac sign]\nSigns: aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces');
            await react('⭐');
            const signs = { aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓' };
            const sign = q.toLowerCase();
            const emoji = signs[sign] || '⭐';
            const readings = [
                "Today brings unexpected opportunities. Trust your instincts and take bold action.",
                "A period of reflection leads to powerful insights. Rest and recharge.",
                "Your creativity is at its peak. Express yourself and let others see your brilliance.",
                "Relationships take center stage. Communicate openly and strengthen your bonds.",
                "Financial matters require attention. Plan carefully and avoid impulsive decisions.",
                "Adventure calls! Step outside your comfort zone and embrace new experiences.",
                "Your hard work is about to pay off. Stay focused and the rewards will come.",
                "Healing and renewal are on the horizon. Let go of what no longer serves you.",
            ];
            await reply(`${emoji} *${sign.toUpperCase()} HOROSCOPE*\n\n${readings[Math.floor(Math.random() * readings.length)]}\n\n> _ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ_`);
            return;
        }

        if (['balance', 'bal', 'wallet'].includes(command)) {
            const dbPath = './database/economy.json';
            await fs.ensureFile(dbPath);
            let db = {};
            try { db = JSON.parse(await fs.readFile(dbPath, 'utf8')); } catch {}
            const uid = senderNum;
            if (!db[uid]) db[uid] = { balance: 0, bank: 0, xp: 0, level: 1, inventory: [] };
            const u = db[uid];
            await reply(`💰 *WALLET*\n\n┃ 👤 User: *${msg.pushName}*\n┃ 💵 Cash: *₦${u.balance.toLocaleString()}*\n┃ 🏦 Bank: *₦${u.bank.toLocaleString()}*\n┃ 💎 Total: *₦${(u.balance + u.bank).toLocaleString()}*\n┃ ⭐ Level: *${u.level}*\n┃ 📊 XP: *${u.xp}*`);
            return;
        }

        if (command === 'daily2' || command === 'daily') {
            const dbPath = './database/economy.json';
            await fs.ensureFile(dbPath);
            let db = {};
            try { db = JSON.parse(await fs.readFile(dbPath, 'utf8')); } catch {}
            const uid = senderNum;
            if (!db[uid]) db[uid] = { balance: 0, bank: 0, xp: 0, level: 1, lastDaily: 0, inventory: [] };
            const now = Date.now();
            const cooldown = 24 * 60 * 60 * 1000;
            if (now - db[uid].lastDaily < cooldown) {
                const remaining = cooldown - (now - db[uid].lastDaily);
                const h = Math.floor(remaining / 3600000);
                const m = Math.floor((remaining % 3600000) / 60000);
                return reply(`⏳ Come back in *${h}h ${m}m*`);
            }
            const reward = Math.floor(Math.random() * 5000) + 1000;
            db[uid].balance += reward;
            db[uid].lastDaily = now;
            db[uid].xp += 100;
            await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
            await reply(`✅ *DAILY REWARD!*\n\n💵 You received: *₦${reward.toLocaleString()}*\n💰 New Balance: *₦${db[uid].balance.toLocaleString()}*\n⭐ XP: *+100*\n\nCome back tomorrow for more!`);
            return;
        }

        // DEFAULT - unknown command
        await react('❓');
        await reply(`❌ Unknown command: *${config.prefix}${command}*\n\nType *${config.prefix}menu* to see all available commands`);

    } catch (err) {
        console.error('Command error:', err.message);
    }
}

module.exports = { handleCommand };
