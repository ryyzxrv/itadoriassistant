/**
 * VCC GENERATOR — generator kartu TEST (Luhn valid) 7 network
 *
 * Adaptasi dari plugin orang (Creator: IzzXd — pure generator offline,
 * tanpa API/dependensi). Yang dihasilkan itu DATA UJI: nomor kartu yang
 * lolos cek Luhn + identitas palsu random — dipakai buat testing form
 * pembayaran/dev, BUKAN kartu beneran (gak ada saldo, gak bisa transaksi).
 *
 * Pakai:
 *   .vcc                 → 1 kartu tiap network (7 kartu)
 *   .vcc visa            → 1 kartu Visa
 *   .vcc visa 3          → 3 kartu Visa
 *   .vcc 3 visa          → sama aja (jumlah boleh di depan)
 *   .vcc all 2           → 2 kartu tiap network
 *   .vcc mc / amex / diners / unionpay → alias network
 * Jumlah: 1-10 (mode all dibatesin 2/network biar pesan gak kepanjangan)
 *
 * Credit asli: IzzXd — https://whatsapp.com/channel/0029VbCv97v9Bb5tC5cZFl0K
 */

const CREATOR = 'IzzXd';
const SALURAN = 'https://whatsapp.com/channel/0029VbCv97v9Bb5tC5cZFl0K';

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const NETWORKS = {
    Visa: { bin: () => '4', length: 16, cvvLen: 3, fmt: [4, 4, 4, 4] },
    MasterCard: { bin: () => pick([randInt(51, 55).toString(), randInt(2221, 2720).toString()]), length: 16, cvvLen: 3, fmt: [4, 4, 4, 4] },
    AmericanExpress: { bin: () => pick(['34', '37']), length: 15, cvvLen: 4, fmt: [4, 6, 5] },
    Discover: { bin: () => pick(['6011', '65', randInt(644, 649).toString()]), length: 16, cvvLen: 3, fmt: [4, 4, 4, 4] },
    JCB: { bin: () => randInt(3528, 3589).toString(), length: 16, cvvLen: 3, fmt: [4, 4, 4, 4] },
    DinersClub: { bin: () => '36', length: 14, cvvLen: 3, fmt: [4, 6, 4] },
    ChinaUnionPay: { bin: () => '62', length: 16, cvvLen: 3, fmt: [4, 4, 4, 4] },
};

function luhnValid(num) {
    let sum = 0, alt = false;
    for (let i = num.length - 1; i >= 0; i--) {
        let d = parseInt(num[i], 10);
        if (alt) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
        alt = !alt;
    }
    return sum % 10 === 0;
}

function formatNumber(num, fmt) {
    let out = '', pos = 0;
    for (const chunk of fmt) {
        if (pos + chunk <= num.length) { out += num.slice(pos, pos + chunk) + ' '; pos += chunk; }
    }
    return out.trim();
}

function generateNumber(network) {
    const cfg = NETWORKS[network];
    const bin = cfg.bin();
    let partial = bin;
    while (partial.length < cfg.length - 1) partial += randInt(0, 9).toString();
    for (let d = 0; d <= 9; d++) {
        if (luhnValid(partial + d)) { partial += d; break; }
    }
    if (partial.length !== cfg.length) throw new Error('Panjang kartu tidak sesuai untuk ' + network);
    return formatNumber(partial, cfg.fmt);
}

const FIRST = ['James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles', 'Mary', 'Patricia', 'Jennifer', 'Linda', 'Barbara', 'Elizabeth', 'Susan', 'Jessica', 'Sarah', 'Karen', 'Daniel', 'Paul', 'Mark', 'Donald', 'George', 'Kenneth', 'Steven', 'Edward', 'Brian', 'Ronald', 'Amanda', 'Melissa', 'Deborah', 'Stephanie', 'Rebecca', 'Sharon', 'Laura', 'Cynthia', 'Dorothy', 'Amy', 'Christopher', 'Andrew', 'Joshua', 'Kevin', 'Justin', 'Brandon', 'Eric', 'Jonathan', 'Adam', 'Timothy', 'Emily', 'Hannah', 'Megan', 'Ashley', 'Samantha', 'Brittany', 'Emma', 'Taylor', 'Abigail', 'Olivia', 'Liam', 'Noah', 'Oliver', 'Elijah', 'Lucas', 'Mason', 'Logan', 'Ethan', 'Aiden', 'Jackson', 'Ava', 'Sophia', 'Isabella', 'Mia', 'Charlotte', 'Amelia', 'Harper', 'Evelyn', 'Abby', 'Luna'];
const LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores', 'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker', 'Cruz', 'Edwards', 'Collins', 'Reyes', 'Stewart'];

const randomName = () => pick(FIRST) + ' ' + pick(LAST);
const randomExpiry = () => String(randInt(1, 12)).padStart(2, '0') + '/' + String(new Date().getFullYear() + randInt(1, 5)).slice(2);

function generateCard(network) {
    const cfg = NETWORKS[network];
    const formatted = generateNumber(network);
    const raw = formatted.replace(/\s/g, '');
    return {
        network,
        number: formatted,
        number_raw: raw,
        name: randomName(),
        expiry: randomExpiry(),
        cvv: String(randInt(cfg.cvvLen === 4 ? 1000 : 100, cfg.cvvLen === 4 ? 9999 : 999)),
        luhn_valid: luhnValid(raw),
    };
}

// Alias network biar gampang diketik
const NETWORK_ALIASES = {
    visa: 'Visa',
    mc: 'MasterCard', mastercard: 'MasterCard',
    amex: 'AmericanExpress', americanexpress: 'AmericanExpress',
    discover: 'Discover',
    jcb: 'JCB',
    diners: 'DinersClub', dinersclub: 'DinersClub',
    unionpay: 'ChinaUnionPay', cup: 'ChinaUnionPay', chinaunionpay: 'ChinaUnionPay',
};

const MAX_PER_NET = 10;      // cap jumlah per network (satu network)
const MAX_PER_NET_ALL = 2;   // cap per network kalau mode all (pesan gak meledak)

const pluginConfig = {
    name: 'vcc',
    alias: ['vccgen', 'ccgen'],
    category: 'tools',
    description: 'Generator kartu TEST (Luhn valid) 7 network — data uji form pembayaran, bukan kartu beneran',
    usage: '.vcc <network> <jumlah>',
    example: '.vcc visa 3',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
    isAdmin: false,
    isBotAdmin: false,
};

function parseArgs(raw) {
    const a = String(raw || '').trim().split(/\s+/).filter(Boolean);
    let networkArg, countArg;
    if (a.length && /^\d+$/.test(a[0])) { countArg = a[0]; networkArg = a[1]; }
    else { networkArg = a[0]; countArg = a[1]; }
    const count = Math.max(1, parseInt(countArg) || 1);
    return { networkArg, count };
}

// null = mode all; array = 1 network; undefined = gak dikenal
function resolveNetwork(networkArg) {
    if (!networkArg || networkArg.toLowerCase() === 'all') return null;
    const keys = Object.keys(NETWORKS);
    const direct = keys.find((n) => n.toLowerCase() === networkArg.toLowerCase());
    if (direct) return [direct];
    const alias = NETWORK_ALIASES[networkArg.toLowerCase()];
    if (alias) return [alias];
    return undefined;
}

function fmtCard(c) {
    return (
        `> Network: *${c.network}*\n` +
        '```' + c.number + '```\n' +
        `> Nama: ${c.name}\n` +
        `> Exp: ${c.expiry} • CVV: \`${c.cvv}\`\n` +
        `> Luhn: ${c.luhn_valid ? '✅ valid' : '❌ invalid'}`
    );
}

async function handler(m, { sock }) {
    try {
        await m.react('⏳');
        const { networkArg, count } = parseArgs(m.text || m.fullArgs);
        const targets = resolveNetwork(networkArg);

        if (targets === undefined) {
            await m.react('❌');
            return m.reply(
                `❌ *ɴᴇᴛᴡᴏʀᴋ ɢᴀᴋ ᴋᴇɴᴀʟ*\n\n` +
                    `> Pilihan: \`visa\` \`mc\` \`amex\` \`discover\` \`jcb\` \`diners\` \`unionpay\` \`all\`\n` +
                    `> Contoh: \`${m.prefix}vcc visa 3\` atau \`${m.prefix}vcc all\``
            );
        }

        const isAll = targets === null;
        const perNet = Math.min(isAll ? MAX_PER_NET_ALL : MAX_PER_NET, count);
        const nets = isAll ? Object.keys(NETWORKS) : targets;
        const cards = [];
        for (const net of nets) for (let i = 0; i < perNet; i++) cards.push(generateCard(net));

        const label = isAll ? `all (${nets.length} network) × ${perNet}` : `${nets[0]} × ${perNet}`;
        const clampNote = perNet < count ? `\n\n> _(jumlah di-clamp ke ${perNet}/network biar pesan gak kepanjangan)_` : '';

        await m.react('✅');
        await m.reply(
            `💳 *ᴠᴄᴄ ɢᴇɴᴇʀᴀᴛᴏʀ*\n` +
                `> ${label}\n\n` +
                cards.map(fmtCard).join('\n\n') +
                clampNote +
                `\n\n> ⚠️ Kartu *TEST* — Luhn valid doang, gak ada saldo & gak bisa buat transaksi.\n` +
                `> Pakai: \`${m.prefix}vcc <network> <1-${MAX_PER_NET}>\` • \`${m.prefix}vcc all\`\n` +
                `> _Credit: ${CREATOR} | ${SALURAN}_`
        );
    } catch (error) {
        try { await m.react('❌'); } catch {}
        m.reply(te(m.prefix, m.command, m.pushName));
    }
}

export { pluginConfig as config, handler };