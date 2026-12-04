module.exports = {
    botName: "ᏴᏀͲ ϴᎷΝᏆХ ᎷᎠ",
    botNameShort: "BGT OMNIX MD",
    prefix: "/",
    ownerNumber: ["2349135113833"],
    ownerName: "BGT",
    botNumber: "",
    mode: "public",
    language: "en",
    timezone: "Africa/Lagos",
    version: "1.0.0",
    
    // Auto Features
    autoRead: true,
    autoTyping: true,
    autoRecording: false,
    antiDelete: true,
    antiCall: false,
    autoViewStatus: true,
    autoStatusReact: true,
    
    // AI
    geminiKey: process.env.GEMINI_KEY || "",
    
    // Telegram
    telegramToken: process.env.TG_TOKEN || "",
    
    // Web
    webPort: process.env.PORT || 3000,
    webUrl: process.env.WEB_URL || "http://localhost:3000",
    
    // Categories list for menu
    categories: [
        { name: "OWNER", emoji: "👑", key: "owner" },
        { name: "GROUP", emoji: "⚔️", key: "group" },
        { name: "ANTI", emoji: "🛡️", key: "anti" },
        { name: "STATUS", emoji: "📲", key: "status" },
        { name: "AI", emoji: "🤖", key: "ai" },
        { name: "DOWNLOADER", emoji: "📥", key: "download" },
        { name: "CONVERTER", emoji: "🎨", key: "converter" },
        { name: "TOOLS", emoji: "🛠️", key: "tools" },
        { name: "FUN", emoji: "🎉", key: "fun" },
        { name: "GAMES", emoji: "🎮", key: "games" },
        { name: "ECONOMY", emoji: "💰", key: "economy" },
        { name: "SEARCH", emoji: "🔍", key: "search" },
        { name: "STICKER", emoji: "🎭", key: "sticker" },
        { name: "MEDIA", emoji: "🎬", key: "media" },
        { name: "ANIME", emoji: "⛩️", key: "anime" },
        { name: "NSFW", emoji: "🔞", key: "nsfw" },
        { name: "SPAM", emoji: "📡", key: "spam" },
    ]
};
