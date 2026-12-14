// warnings for the site admin when approving a recommendation (they never block)

const DISPOSABLE = ['juicymails.com', 'tempmailplus.net', 'btsblock.com', 'online-mailer.com', 'smsjuicy.com',
    'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'yopmail.com', 'temp-mail.org'];

const split = (email) => {
    const [local = '', domain = ''] = String(email || '').trim().toLowerCase().split('@');
    return { local: domain === 'gmail.com' ? local.split('+')[0].replace(/\./g, '') : local, domain };
};

// edit distance, used to spot addresses that differ by a character or two
function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = row;
    }
    return prev[b.length];
}

export function recommendationFlags(rec, business, allRecs = []) {
    const flags = [];
    const writer = split(rec.user_email);
    const owner = split(business?.owner_email || rec.business_owner_email);

    if (writer.local && owner.local) {
        const [short, long] = [writer.local, owner.local].sort((a, b) => a.length - b.length);
        if (writer.local === owner.local && writer.domain === owner.domain) flags.push('אותו מייל כמו של בעל העסק');
        else if (short.length >= 6 && (long.includes(short) || distance(short, long) <= 1)) flags.push('מייל דומה מאוד לשל בעל העסק');
    }
    if (DISPOSABLE.includes(writer.domain)) flags.push('כתובת מייל זמנית');
    if (rec.submitter_fingerprint && business?.owner_fingerprints?.includes(rec.submitter_fingerprint)) flags.push('אותו דפדפן כמו של בעל העסק');
    if (rec.submitter_ip && business?.owner_ips?.includes(rec.submitter_ip)) flags.push('אותה כתובת IP כמו של בעל העסק');

    const others = allRecs.filter((r) => r.id !== rec.id && r.business_id === rec.business_id);
    if (rec.submitter_fingerprint && others.some((r) => r.submitter_fingerprint === rec.submitter_fingerprint)) flags.push('עוד המלצה על העסק מאותו דפדפן');
    if (rec.submitter_ip && others.some((r) => r.submitter_ip === rec.submitter_ip)) flags.push('עוד המלצה על העסק מאותה כתובת IP');
    return flags;
}
